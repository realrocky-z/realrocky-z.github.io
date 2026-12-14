import base64
import json
from pathlib import Path
import sqlite3
import tempfile
import unittest
import sys
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[3]))
import mcp_server
import serve


class AgentToolTests(unittest.TestCase):
    def setUp(self):
        self.connection = sqlite3.connect(":memory:")
        self.connection.execute("CREATE TABLE orders (order_id TEXT, qty INTEGER)")
        self.connection.executemany("INSERT INTO orders VALUES (?, ?)", [(f"PO-{i:03}", i) for i in range(75)])
        self.connection.execute("PRAGMA query_only=ON")
        self.project = {"project_name": "Test project", "business": {"业务问题": "检查订单"}}

    def tearDown(self):
        self.connection.close()

    def test_context_schema_and_query_results_are_available(self):
        self.assertEqual(serve.run_tool("get_project_context", {}, self.connection, self.project), self.project)
        self.assertEqual(serve.run_tool("list_tables", {}, self.connection, self.project)["tables"], ["orders"])
        fields = serve.run_tool("describe_table", {"table": "orders"}, self.connection, self.project)
        self.assertEqual([field["name"] for field in fields["columns"]], ["order_id", "qty"])
        result = serve.run_tool("run_readonly_sql", {"sql": "SELECT * FROM orders ORDER BY order_id", "purpose": "test limit"}, self.connection, self.project)
        self.assertEqual(len(result["rows"]), 50)
        self.assertTrue(result["truncated"])

    def test_write_and_multi_statement_queries_are_rejected(self):
        for sql in ("DELETE FROM orders", "SELECT 1; DROP TABLE orders", "WITH x AS (SELECT 1) DELETE FROM orders"):
            with self.assertRaises(ValueError):
                serve.run_tool("run_readonly_sql", {"sql": sql, "purpose": "safety test"}, self.connection, self.project)
        count = self.connection.execute("SELECT COUNT(*) FROM orders").fetchone()[0]
        self.assertEqual(count, 75)

    def test_mcp_manifest_and_tool_call_share_the_api_tool_registry(self):
        tools = mcp_server.handle({"id": 1, "method": "tools/list"}, self.connection, self.project, "")
        names = {tool["name"] for tool in tools["result"]["tools"]}
        self.assertEqual(names, {item["function"]["name"] for item in serve.TOOLS})
        result = mcp_server.handle({"id": 2, "method": "tools/call", "params": {"name": "list_tables", "arguments": {}}}, self.connection, self.project, "")
        self.assertIn('"orders"', result["result"]["content"][0]["text"])

    def test_mcp_server_loads_only_an_exported_local_project(self):
        database = self.connection.serialize()
        exported = {"format": "sqlf-project", "version": 1, "title": "Test project", "business": self.project["business"], "database": base64.b64encode(database).decode("ascii")}
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "project.json"
            path.write_text(json.dumps(exported), encoding="utf-8")
            connection, context = mcp_server.make_server(path)
            try:
                self.assertEqual(context["project_name"], "Test project")
                self.assertEqual(context["tables"][0]["name"], "orders")
                self.assertEqual(connection.execute("SELECT COUNT(*) FROM orders").fetchone()[0], 75)
            finally:
                connection.close()

    def test_interpret_results_prompt_is_discoverable_and_uses_original_goal(self):
        initialized = mcp_server.handle({"id": 1, "method": "initialize", "params": {}}, self.connection, self.project, "")
        self.assertTrue(initialized["result"]["capabilities"]["prompts"])
        prompts = mcp_server.handle({"id": 2, "method": "prompts/list"}, self.connection, self.project, "")
        names = {prompt["name"] for prompt in prompts["result"]["prompts"]}
        self.assertIn("interpret_query_results", names)
        result = mcp_server.handle(
            {"id": 3, "method": "prompts/get", "params": {"name": "interpret_query_results"}},
            self.connection, self.project, "",
        )
        text = result["result"]["messages"][0]["content"]["text"]
        self.assertIn("检查订单", text)
        self.assertIn("run_readonly_sql", text)
        self.assertIn("business impact", text)

    def test_custom_base_urls_support_both_protocol_shapes(self):
        self.assertEqual(serve.provider_urls("anthropic", "https://api.anthropic.com"), ("https://api.anthropic.com/v1/messages", "https://api.anthropic.com/v1/models"))
        self.assertEqual(serve.provider_urls("openai", "https://gateway.example/v1/"), ("https://gateway.example/v1/chat/completions", "https://gateway.example/v1/models"))
        self.assertEqual(serve.validate_base_url("http://localhost:9000/v1/"), "http://localhost:9000/v1")
        for invalid in ("http://gateway.example/v1", "https://user:secret@gateway.example/v1", "file:///tmp/api"):
            with self.assertRaises(ValueError):
                serve.validate_base_url(invalid)

    def test_custom_questions_are_passed_to_both_agent_roles(self):
        database = base64.b64encode(self.connection.serialize()).decode("ascii")
        payload = {"project": self.project, "database": database, "custom_questions": ["Which items may run short next month?"]}
        output = json.dumps({"analysis": "Reviewed the custom question", "suggestions": [{"question": "Next month risk", "reason": "Plan supply", "sql": "SELECT order_id FROM orders LIMIT 5"}]})
        with patch.object(serve, "ACTIVE_PROVIDER", "openai"), patch.object(serve, "API_KEY", "test-key"), patch.object(serve, "API_BASE_URL", "https://api.openai.com/v1"), patch.object(serve, "API_MODEL", "test-model"), patch.object(serve, "run_provider_phase", side_effect=["business handoff", output]) as phase:
            result = serve.analyze_with_tools(payload)
        self.assertEqual(json.loads(result["content"])["analysis"], "Reviewed the custom question")
        user_prompts = [call.args[4] for call in phase.call_args_list]
        self.assertTrue(all("Which items may run short next month?" in prompt for prompt in user_prompts))


if __name__ == "__main__":
    unittest.main()
