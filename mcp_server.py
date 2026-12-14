"""Expose a saved SQL Forge project through the MCP stdio transport (stdlib only).

与页面同一套口径契约：项目 JSON 里的 brief 会原样带给 Agent，
包含五栏字段、证据和「仍需用户输入」的问题。
"""
import argparse
import base64
import json
import sqlite3
import sys
from pathlib import Path

from serve import TOOLS, run_tool


def mcp_tools():
    return [{"name": item["function"]["name"], "description": item["function"]["description"], "inputSchema": item["function"]["parameters"]} for item in TOOLS]


def make_server(project_file):
    project = json.loads(Path(project_file).read_text(encoding="utf-8"))
    encoded = project.get("database")
    if not encoded:
        raise ValueError("Project file does not contain a database")
    database = base64.b64decode(encoded, validate=True)
    connection = sqlite3.connect(":memory:")
    connection.deserialize(database)
    connection.execute("PRAGMA query_only=ON")
    tasks = project.get("tasks") or []
    rated = [
        task for task in tasks
        if isinstance(task, dict) and isinstance(task.get("rating"), dict)
        and task["rating"].get("stars") in range(1, 6)
    ]
    context = {
        "project_name": project.get("title", ""),
        "business": project.get("business", {}),
        "brief": project.get("brief"),
        "tasks": rated[-5:],
        "tables": [
            {"name": row[0], "columns": [c[1] for c in connection.execute("PRAGMA table_info(\"" + row[0].replace('"', '""') + "\")").fetchall()]}
            for row in connection.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
        ],
    }
    return connection, context


def send(message):
    sys.stdout.write(json.dumps(message, ensure_ascii=False, separators=(",", ":")) + "\n")
    sys.stdout.flush()


def handle(message, connection, context, project_file):
    method = message.get("method", "")
    request_id = message.get("id")
    params = message.get("params", {}) or {}
    if method == "notifications/initialized":
        return None
    if method == "initialize":
        return {"jsonrpc": "2.0", "id": request_id, "result": {"protocolVersion": params.get("protocolVersion", "2025-03-26"), "capabilities": {"tools": {"listChanged": False}, "resources": {"listChanged": False}, "prompts": {"listChanged": False}}, "serverInfo": {"name": "sql-forge", "version": "2.0.2"}}}
    if method == "ping":
        return {"jsonrpc": "2.0", "id": request_id, "result": {}}
    if method == "tools/list":
        return {"jsonrpc": "2.0", "id": request_id, "result": {"tools": mcp_tools()}}
    if method == "resources/list":
        return {"jsonrpc": "2.0", "id": request_id, "result": {"resources": [{"uri": "sqlforge://project/context", "name": "SQL Forge project context", "mimeType": "application/json", "description": "Project form, business brief with evidence and open questions, and the observed SQLite schema; no rows."}, {"uri": "sqlforge://project/skill", "name": "SQL Forge analysis skill", "mimeType": "text/markdown", "description": "Business-analysis workflow, evidence rules, and SQL constraints."}]}}
    if method == "resources/read":
        uri = params.get("uri", "")
        if uri == "sqlforge://project/context":
            text = json.dumps(context, ensure_ascii=False, indent=2)
            mime = "application/json"
        elif uri == "sqlforge://project/skill":
            text = (Path(__file__).parent / "work/quagent/agent-skill.md").read_text(encoding="utf-8")
            mime = "text/markdown"
        else:
            return {"jsonrpc": "2.0", "id": request_id, "error": {"code": -32602, "message": "Unknown resource"}}
        return {"jsonrpc": "2.0", "id": request_id, "result": {"contents": [{"uri": uri, "mimeType": mime, "text": text}]}}
    if method == "prompts/list":
        return {"jsonrpc": "2.0", "id": request_id, "result": {"prompts": [
            {"name": "analyze_business_question", "description": "Inspect project context and brief, ask the user for open decisions, then prepare verified read-only SQL suggestions."},
            {"name": "interpret_query_results", "description": "Use the original business goal and project brief to explain SQL results, distinguishing observed facts from limits and assumptions."},
        ]}}
    if method == "prompts/get":
        name = params.get("name")
        if name not in {"analyze_business_question", "interpret_query_results"}:
            return {"jsonrpc": "2.0", "id": request_id, "error": {"code": -32602, "message": "Unknown prompt"}}
        skill = (Path(__file__).parent / "work/quagent/agent-skill.md").read_text(encoding="utf-8")
        if name == "interpret_query_results":
            instruction = "Use the original business question, decision, scope, metric definitions, grain, and open questions in the saved project context. Run the current or explicitly supplied read-only SQL query with run_readonly_sql if results are not already available in this conversation. Explain what the returned rows directly show, cite field names and values, state the returned row count and limitations, and say what the result cannot establish. Do not invent comparisons, causal effects, or business impact."
            description = "Interpret SQL query results against the user's original business goal."
        else:
            instruction = "Use the SQL Forge tools to inspect the project and verify your suggestions."
            description = "SQL Forge business-analysis workflow"
        return {"jsonrpc": "2.0", "id": request_id, "result": {"description": description, "messages": [{"role": "user", "content": {"type": "text", "text": skill + "\n\nProject context:\n" + json.dumps(context, ensure_ascii=False, indent=2) + "\n\n" + instruction}}]}}
    if method == "tools/call":
        name = params.get("name", "")
        args = params.get("arguments", {}) or {}
        try:
            result = run_tool(name, args, connection, context)
            return {"jsonrpc": "2.0", "id": request_id, "result": {"content": [{"type": "text", "text": json.dumps(result, ensure_ascii=False, default=str)}], "isError": False}}
        except Exception as error:
            return {"jsonrpc": "2.0", "id": request_id, "result": {"content": [{"type": "text", "text": str(error)[:300]}], "isError": True}}
    if request_id is not None:
        return {"jsonrpc": "2.0", "id": request_id, "error": {"code": -32601, "message": f"Method not found: {method}"}}
    return None


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stdin.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description="Expose a SQL Forge saved project as MCP tools over stdio")
    parser.add_argument("--project", required=True, help="Path to an exported SQL Forge project JSON file")
    args = parser.parse_args()
    connection, context = make_server(args.project)
    print("SQL Forge MCP server ready; data remains in this local process.", file=sys.stderr, flush=True)
    try:
        for line in sys.stdin:
            try:
                message = json.loads(line)
                response = handle(message, connection, context, args.project)
                if response is not None:
                    send(response)
            except Exception as error:
                print(f"MCP request error: {str(error)[:200]}", file=sys.stderr, flush=True)
    finally:
        connection.close()


if __name__ == "__main__":
    main()
