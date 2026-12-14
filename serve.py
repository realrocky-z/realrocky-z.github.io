"""Local SQL Forge server, Agent tool router, and optional MCP-compatible API bridge."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
import base64
import json
import os
import sqlite3
import time
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
PORT = int(os.environ.get("SQLF_PORT", "8773"))
PROVIDERS = {
    "anthropic": {"label": "Anthropic API", "default_base_url": "https://api.anthropic.com", "model": "claude-sonnet-4-20250514", "protocol": "anthropic"},
    "openai": {"label": "OpenAI API", "default_base_url": "https://api.openai.com/v1", "model": "gpt-4.1-mini", "protocol": "openai"},
}
ACTIVE_PROVIDER = os.environ.get("SQLF_API_PROVIDER", "").strip().lower()
API_KEY = os.environ.get("SQLF_API_KEY", "")
API_MODEL = os.environ.get("SQLF_API_MODEL", "")
API_BASE_URL = os.environ.get("SQLF_API_BASE_URL", "")
if ACTIVE_PROVIDER not in PROVIDERS or not API_KEY:
    ACTIVE_PROVIDER, API_KEY, API_MODEL, API_BASE_URL = "", "", "", ""
else:
    API_MODEL = API_MODEL or PROVIDERS[ACTIVE_PROVIDER]["model"]
    API_BASE_URL = API_BASE_URL or PROVIDERS[ACTIVE_PROVIDER]["default_base_url"]


def provider_urls(provider, base_url):
    base = base_url.rstrip("/")
    if provider == "anthropic":
        prefix = base if base.endswith("/v1") else base + "/v1"
        return prefix + "/messages", prefix + "/models"
    prefix = base if base.endswith("/v1") else base + "/v1"
    return prefix + "/chat/completions", prefix + "/models"


def validate_base_url(value):
    base = str(value or "").strip().rstrip("/")
    parsed = urlsplit(base)
    local_hosts = {"localhost", "127.0.0.1", "::1"}
    try:
        _ = parsed.port
    except ValueError:
        raise ValueError("Base URL contains an invalid port") from None
    if parsed.scheme != "https" and not (parsed.scheme == "http" and parsed.hostname in local_hosts):
        raise ValueError("Base URL must use HTTPS; HTTP is allowed only for localhost")
    if not parsed.hostname or parsed.username or parsed.password or parsed.query or parsed.fragment:
        raise ValueError("Enter a valid Base URL without credentials, query, or fragment")
    return base

TOOLS = [
    {"type": "function", "function": {"name": "get_project_context", "description": "Read the project name and user-entered business goals, scope, metrics, and relationship rules.", "parameters": {"type": "object", "properties": {}, "additionalProperties": False}}},
    {"type": "function", "function": {"name": "get_feedback", "description": "Read recent user ratings, notes, and SQL from recorded tasks. Prefer high-star examples; explain changes for low-star ones.", "parameters": {"type": "object", "properties": {}, "additionalProperties": False}}},
    {"type": "function", "function": {"name": "list_tables", "description": "List tables in the imported SQLite database.", "parameters": {"type": "object", "properties": {}, "additionalProperties": False}}},
    {"type": "function", "function": {"name": "describe_table", "description": "Inspect columns and types for one table.", "parameters": {"type": "object", "properties": {"table": {"type": "string"}}, "required": ["table"], "additionalProperties": False}}},
    {"type": "function", "function": {"name": "run_readonly_sql", "description": "Run one read-only SELECT or WITH query against the local database. At most 50 rows are returned to the model for analysis.", "parameters": {"type": "object", "properties": {"sql": {"type": "string"}, "purpose": {"type": "string"}}, "required": ["sql", "purpose"], "additionalProperties": False}}},
]


def quote_identifier(value):
    return '"' + str(value).replace('"', '""') + '"'


def run_tool(name, args, conn, project):
    if name == "get_project_context":
        return project
    if name == "get_feedback":
        return {"feedback": project.get("tasks", project.get("feedback", []))[-5:]}
    if name == "list_tables":
        rows = conn.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").fetchall()
        return {"tables": [r[0] for r in rows]}
    if name == "describe_table":
        table = args.get("table", "")
        exists = conn.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?", (table,)).fetchone()
        if not exists:
            raise ValueError("Unknown table")
        rows = conn.execute("PRAGMA table_info(" + quote_identifier(table) + ")").fetchall()
        return {"table": table, "columns": [{"name": r[1], "type": r[2], "primary_key": bool(r[5])} for r in rows]}
    if name == "run_readonly_sql":
        sql = str(args.get("sql", "")).strip()
        if len(sql) > 50_000:
            raise ValueError("Query is too large")
        normalized = sql.rstrip().rstrip(";").strip()
        if not normalized or ";" in normalized or normalized.split(None, 1)[0].upper() not in {"SELECT", "WITH"}:
            raise ValueError("Use one read-only SELECT or WITH query")
        started = time.monotonic()
        conn.set_progress_handler(lambda: 1 if time.monotonic() - started > 5 else 0, 1000)
        try:
            try:
                cursor = conn.execute(normalized)
            except sqlite3.Error as error:
                message = str(error)
                if "readonly" in message.lower():
                    raise ValueError("SQLite rejected a write attempt; use read-only SQL") from None
                raise ValueError("SQL query error: " + message[:220]) from None
            columns = [col[0] for col in cursor.description or []]
            raw_rows = cursor.fetchmany(51)
            truncated = len(raw_rows) > 50
            columns = columns[:50]
            rows = [[str(value)[:1000] if isinstance(value, str) else value for value in row[:50]] for row in raw_rows[:50]]
            result = {"purpose": str(args.get("purpose", ""))[:300], "columns": columns, "rows": rows, "truncated": truncated}
            while rows and len(json.dumps(result, ensure_ascii=False, default=str).encode("utf-8")) > 80_000:
                rows.pop()
                result["truncated"] = True
            return result
        finally:
            conn.set_progress_handler(None, 0)
    raise ValueError("Unknown tool")


def run_provider_phase(provider, key, model, system_prompt, user_prompt, conn, project, trace, phase):
    config = PROVIDERS[provider]
    anthropic = config["protocol"] == "anthropic"
    api_url, _ = provider_urls(provider, API_BASE_URL)
    messages = [{"role": "user", "content": user_prompt}]
    anthropic_tools = [{"name": item["function"]["name"], "description": item["function"]["description"], "input_schema": item["function"]["parameters"]} for item in TOOLS]
    tool_count = 0
    for _ in range(7):
        if anthropic:
            payload = {"model": model, "max_tokens": 4096, "system": system_prompt, "messages": messages, "tools": anthropic_tools, "temperature": 0.2}
            headers = {"x-api-key": key, "anthropic-version": "2023-06-01", "Content-Type": "application/json"}
        else:
            payload = {"model": model, "messages": [{"role": "system", "content": system_prompt}, *messages], "tools": TOOLS, "tool_choice": "auto", "temperature": 0.2, "stream": False}
            headers = {"Authorization": f"Bearer {key}", "Content-Type": "application/json"}
        request_body = json.dumps(payload).encode("utf-8")
        request = Request(api_url, data=request_body, headers=headers, method="POST")
        with urlopen(request, timeout=90) as response:
            result = json.loads(response.read(4_000_001))
        if anthropic:
            blocks = result.get("content", [])
            calls = [block for block in blocks if block.get("type") == "tool_use"]
            content = "\n".join(block.get("text", "") for block in blocks if block.get("type") == "text")
            if not calls:
                if not content.strip():
                    raise ValueError("Agent returned an empty response")
                return content
            messages.append({"role": "assistant", "content": blocks})
            tool_results = []
        else:
            message = result["choices"][0]["message"]
            calls = message.get("tool_calls") or []
            if not calls:
                content = message.get("content", "")
                if not isinstance(content, str) or not content.strip():
                    raise ValueError("Agent returned an empty response")
                return content
            messages.append(message)
        for call in calls:
            if anthropic:
                call_id = call.get("id", "")
                name = call.get("name", "")
                args = call.get("input", {})
            else:
                call_id = call.get("id", "")
                fn = call.get("function", {})
                name = fn.get("name", "")
                args = json.loads(fn.get("arguments", "{}"))
            tool_count += 1
            if tool_count > 8:
                raise ValueError("Agent reached the tool-call limit")
            try:
                output = run_tool(name, args, conn, project)
                rows = len(output.get("rows", [])) if isinstance(output, dict) else None
                trace.append({"phase": phase, "tool": name, "purpose": args.get("purpose", ""), "rows": rows, "status": "completed"})
            except Exception as error:
                output = {"error": str(error)[:240]}
                trace.append({"phase": phase, "tool": name or "unknown", "purpose": args.get("purpose", "") if isinstance(args, dict) else "", "status": "needs revision"})
            encoded_output = json.dumps(output, ensure_ascii=False, default=str)
            if anthropic:
                tool_results.append({"type": "tool_result", "tool_use_id": call_id, "content": encoded_output})
            else:
                messages.append({"role": "tool", "tool_call_id": call_id, "content": encoded_output})
        if anthropic:
            messages.append({"role": "user", "content": tool_results})
    raise ValueError("Agent did not finish within the allowed tool steps")


def analyze_with_tools(payload):
    try:
        project = payload["project"]
        encoded = payload["database"]
        database = base64.b64decode(encoded, validate=True)
    except (KeyError, TypeError, ValueError):
        raise ValueError("Project context or database is invalid")
    if len(database) > 35 * 1024 * 1024:
        raise ValueError("Imported database exceeds the local API limit")
    custom_questions = payload.get("custom_questions", [])
    if not isinstance(custom_questions, list) or len(custom_questions) > 5 or any(not isinstance(q, str) or len(q) > 1000 for q in custom_questions):
        raise ValueError("Custom questions must be a list of up to five short text questions")
    conn = sqlite3.connect(":memory:")
    conn.deserialize(database)
    conn.execute("PRAGMA query_only=ON")
    trace = []
    skill_path = ROOT / "work/quagent/agent-skill.md"
    skill = skill_path.read_text(encoding="utf-8") if skill_path.exists() else "Use the project tools carefully; verify table names and fields before suggesting SQL."
    context = json.dumps(project, ensure_ascii=False, indent=2)
    try:
        business_findings = run_provider_phase(
            ACTIVE_PROVIDER, API_KEY, API_MODEL,
            "You are the Business Analyst on an SQL analysis team. Read the user-provided project form and use the available tools to inspect the actual schema and a small, relevant sample. Identify the user's decision, data grain, metric assumptions, and missing definitions. Do not invent fields. Return concise findings for your SQL Analyst colleague.\n\nWorkflow skill:\n" + skill,
            "Project context:\n" + context + ("\n\nUser's additional questions:\n" + json.dumps(custom_questions, ensure_ascii=False) if custom_questions else ""),
            conn, project, trace, "Business Analyst",
        )
        final_json = run_provider_phase(
            ACTIVE_PROVIDER, API_KEY, API_MODEL,
            "You are the SQL Analyst collaborating with a Business Analyst. Use the shared project tools to validate each proposed query against the real local schema and inspect only the results needed to answer the stated goal. Return strict JSON only, no Markdown: {\"analysis\":\"...\",\"suggestions\":[{\"question\":\"...\",\"reason\":\"...\",\"sql\":\"SELECT ...\"},{\"question\":\"...\",\"reason\":\"...\",\"sql\":\"SELECT ...\"},{\"question\":\"...\",\"reason\":\"...\",\"sql\":\"SELECT ...\"}]}. Every query must be one read-only SELECT/WITH statement using existing fields.\n\nWorkflow skill:\n" + skill,
            "Project context:\n" + context + "\n\nBusiness Analyst handoff:\n" + business_findings + ("\n\nPrioritize these additional user questions:\n" + json.dumps(custom_questions, ensure_ascii=False) if custom_questions else ""),
            conn, project, trace, "SQL Analyst",
        )
        return {"content": final_json, "trace": trace, "provider": PROVIDERS[ACTIVE_PROVIDER]["label"], "model": API_MODEL}
    finally:
        conn.close()


class ForgeHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_json(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False, default=str).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        origin = self.headers.get("Origin", "")
        if origin in self.allowed_origins():
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
        self.end_headers()
        self.wfile.write(body)

    def allowed_origins(self):
        return {f"http://127.0.0.1:{port}" for port in (8772, 8773, 8774)} | {f"http://localhost:{port}" for port in (8772, 8773, 8774)}

    def loopback_only(self):
        origin = self.headers.get("Origin", "")
        host = self.headers.get("Host", "").lower()
        return host in {f"127.0.0.1:{PORT}", f"localhost:{PORT}"} and (not origin or origin in self.allowed_origins())

    def do_GET(self):
        if self.path == "/api/status":
            self.send_json(200, {"available": bool(API_KEY), "provider": PROVIDERS.get(ACTIVE_PROVIDER, {}).get("label", ""), "model": API_MODEL if API_KEY else "", "base_url": API_BASE_URL if API_KEY else ""})
            return
        super().do_GET()

    def do_OPTIONS(self):
        if not self.loopback_only():
            self.send_json(403, {"error": "Local API requests are restricted to SQL Forge"})
            return
        self.send_response(204)
        origin = self.headers.get("Origin", "")
        if origin in self.allowed_origins():
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Max-Age", "600")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_POST(self):
        global ACTIVE_PROVIDER, API_KEY, API_MODEL, API_BASE_URL
        if not self.loopback_only():
            self.send_json(403, {"error": "Local API requests are restricted to the SQL Forge page"})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length < 1 or length > 50 * 1024 * 1024:
                self.send_json(413, {"error": "Request is empty or too large"})
                return
            payload = json.loads(self.rfile.read(length))
            if self.path == "/api/config":
                provider = str(payload.get("provider", "")).lower()
                key = str(payload.get("api_key", "")).strip()
                model = str(payload.get("model", "")).strip()
                base_url = str(payload.get("base_url", "")).strip()
                if provider not in PROVIDERS or not 12 <= len(key) <= 500:
                    self.send_json(400, {"error": "Choose a supported provider and enter a valid API key"})
                    return
                try:
                    base_url = validate_base_url(base_url or PROVIDERS[provider]["default_base_url"])
                except ValueError as error:
                    self.send_json(400, {"error": str(error)})
                    return
                _, models_url = provider_urls(provider, base_url)
                validation_headers = {"Content-Type": "application/json"}
                if PROVIDERS[provider]["protocol"] == "anthropic":
                    validation_headers.update({"x-api-key": key, "anthropic-version": "2023-06-01"})
                else:
                    validation_headers["Authorization"] = f"Bearer {key}"
                models_response = None
                try:
                    with urlopen(Request(models_url, headers=validation_headers), timeout=25) as check:
                        models_response = json.loads(check.read(1_000_001))
                except HTTPError as error:
                    if error.code not in {404, 405, 501}:
                        self.send_json(401, {"error": f"Provider rejected the API key or request (HTTP {error.code})"})
                        return
                except (URLError, TimeoutError) as error:
                    self.send_json(502, {"error": f"Could not reach Base URL: {str(error)[:180]}"})
                    return
                available_models = models_response.get("data", []) if isinstance(models_response, dict) else []
                allowed_ids = {item.get("id") for item in available_models if isinstance(item, dict)}
                if model and allowed_ids and model not in allowed_ids:
                    self.send_json(400, {"error": "The selected model is not available to this API key"})
                    return
                ACTIVE_PROVIDER, API_KEY = provider, key
                API_MODEL = model[:120] or PROVIDERS[provider]["model"]
                API_BASE_URL = base_url
                self.send_json(200, {"available": True, "provider": PROVIDERS[provider]["label"], "model": API_MODEL, "base_url": API_BASE_URL})
                return
            if self.path != "/api/agent":
                self.send_json(404, {"error": "Not found"})
                return
            if not API_KEY:
                self.send_json(503, {"error": "Connect an API provider first"})
                return
            self.send_json(200, analyze_with_tools(payload))
        except HTTPError as error:
            self.send_json(502, {"error": f"Provider returned HTTP {error.code}"})
        except (URLError, TimeoutError):
            self.send_json(502, {"error": "Could not reach the configured provider"})
        except Exception as error:
            self.send_json(502, {"error": str(error)[:300]})


if __name__ == "__main__":
    print(f"SQL Forge: http://127.0.0.1:{PORT}/work/quagent/", flush=True)
    print("API keys entered on the local page stay in this process and are never written to disk.", flush=True)
    ThreadingHTTPServer(("127.0.0.1", PORT), ForgeHandler).serve_forever()
