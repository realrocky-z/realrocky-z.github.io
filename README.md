# SQL Forge

SQL Forge is a local-first, Agent-assisted SQL workbench. It helps a user turn a business question into inspectable SQL: import a SQLite database or CSV files, define what the data means, let an Agent inspect the schema and selected query results, then review and run its suggestions.

The downloaded package is the application. An exported `sqlf-project.json` is a separate project file containing the imported database and its analysis settings.

## What it can do

- Import one SQLite database (`.db`, `.sqlite`, `.sqlite3`) or multiple UTF-8 CSV files.
- Read table and column definitions, and collect the user's business question, decision, scope, metrics, grain, and join rules.
- Demonstrate an Analyst-to-SQL-Analyst workflow locally without an API, or use Anthropic/OpenAI APIs for live tool-calling analysis.
- Give an Agent read-only tools to inspect the project, list tables, describe columns, and run a query against the local SQLite database.
- Offer the same tools through a standard MCP stdio server for Codex, Claude Code, DeepSeek Harness, and other MCP-capable clients.
- Review suggested SQL before execution, inspect results, save queries, and export a portable project.
- Include two sample workflows: spare-parts orders and receipts, plus food-delivery data with six related tables.

## Quick start

1. Unzip the package into a folder you can write to.
2. Install Python 3.11 or later. The local server uses Python's standard library; no `pip install` step is required.
3. Open a terminal in the unzipped folder and run:

   ```sh
   python serve.py
   ```

   On Windows, `py serve.py` also works when the Python launcher is installed.

4. Open the local address printed in the terminal. By default it is `http://127.0.0.1:8773/work/quagent/`.
5. Choose **Create a workspace**, then load one of the examples or import your own data.

If port 8773 is already in use, stop the other local SQL Forge server or change `PORT` in `serve.py`, then open the address printed by the server.

## Typical workflow

1. Select **Create a workspace**, then choose the spare-parts or food-delivery example, or import one SQLite file or several CSV files.
2. Expand the detected tables to inspect their columns. Name the project and define the business question, decision, scope, metric rules, row grain, and join keys. The project JSON updates alongside the form.
3. Choose simulated analysis, configure a live API through the local Python service, or connect an MCP-capable Agent to the saved project. The simulation demonstrates the workflow without model inference.
4. Review **Suggested questions**. Add a custom question, or select multiple suggestions to run up to three read-only checks at once. Inspect the SQL and each result before opening it in the SQL workbench.
5. Save useful queries and export the project when you want to resume later or move it to another browser. The project export includes a full database copy; it is separate from the application ZIP.

## Two ways to demonstrate Agent analysis

### Simulated tool collaboration

Choose **Simulated Agent tool collaboration** on the Agent step. The demo follows the same visible stages as live analysis: a Business Analyst reads the project form and schema, then an SQL Analyst checks suggested read-only queries. The queries run against the current database in the browser's SQL worker. The page shows the simulated tool-call trace and resulting suggestions.

Simulation does not call an AI model, does not require an API key, and does not send project information or query results outside the browser. Its responses are deterministic examples, not model-generated analysis.

### Live API tool collaboration

Live API mode is available when SQL Forge is running through `python serve.py` on your computer. The hosted static preview does not have a private API proxy, so it remains in simulation/manual mode.

1. On the Agent step, choose **Anthropic API** or **OpenAI API**. Enter an API key and model ID. Base URL is optional: it defaults to the official endpoint, or can be set to a provider-compatible API root.
2. Select **Connect API**. The key and Base URL are sent to the local server over loopback. The key stays in that Python process's memory and is not written to a file. Restarting the server clears it unless you separately configured environment variables.
3. Select **Run real Agent**. Before each analysis, SQL Forge shows what will be sent and asks you to confirm.
4. The local tool router runs two specialist stages—Business Analyst and SQL Analyst—against the project. They share one configured provider/model but have separate responsibilities. The Agent can call `get_project_context`, `list_tables`, `describe_table`, and `run_readonly_sql`.
5. Inspect the tool trace and suggestions. Review the proposed SQL before entering the SQL workbench.

For live API mode, the browser sends a temporary copy of the imported SQLite database over loopback to the local Python companion so its tools can query it. The companion does not write that copy to disk or forward the database file to the model. The provider receives the project name, business definitions, table/column structure, and query results returned by Agent tool calls. Each tool result is capped at 50 rows; the Agent should request only what it needs. These query results are sent to the configured provider so it can analyze them. Review that provider's data policy and your organization's rules before confirming. The local router allows one read-only `SELECT` or `WITH` statement per tool call and applies a five-second query limit.

The API setting is process-local. It is not encrypted or persisted by SQL Forge, and the key is cleared when the server stops. Connecting validates the key and, when available, the model list before enabling analysis. Live requests may incur charges under your provider account; use a model that supports tool/function calling. The app supports Anthropic Messages-compatible and OpenAI Chat Completions-compatible endpoints through Base URL configuration. For a compatible provider, enter its API root and a model ID it accepts. Codex, Claude Code, and DeepSeek Harness can instead connect through the bundled MCP server.

The Agent suggestions panel also supports custom business questions. Select several suggestions and run them in parallel; up to three read-only queries run at once in separate SQLite Workers, and each result is displayed separately. Each Worker receives its own in-memory copy of the current database. In simulation mode, a custom question is shown with a schema-based sample query; connect a live Agent to have the model formulate SQL for the question.

## Connect an MCP-capable Agent

The package includes `mcp_server.py`, which exposes the same read-only tool registry over MCP stdio. This is useful when you want Codex, Claude Code, DeepSeek Harness, or another MCP client to run its own Agent workflow instead of using the in-page API mode.

First export the current project from the SQL workbench. The MCP server reads that saved project file, including its SQLite database, in a local Python process. It does not read unsaved browser state. Keep the project file on your computer; it contains a full, unencrypted database copy.

For Codex, add an entry like this to your MCP configuration and replace both paths with absolute paths on your computer:

```toml
[mcp_servers.sql_forge]
command = "python"
args = [
  "C:/path/to/sqlf-update/mcp_server.py",
  "--project",
  "C:/path/to/sqlf-project.json",
]
```

For Claude Code, run the equivalent command with your actual paths:

```sh
claude mcp add --transport stdio sql-forge -- python /path/to/sqlf-update/mcp_server.py --project /path/to/sqlf-project.json
```

DeepSeek Harness and other MCP clients use the same stdio command in their MCP server configuration. Restart or reload the Agent client after changing its configuration. The server exposes a project-context resource, the `sqlforge://project/skill` workflow resource, an `analyze_business_question` prompt, and these tools:

- `get_project_context` — read the project form and schema
- `list_tables` — list available tables
- `describe_table` — inspect one table's columns
- `run_readonly_sql` — run one bounded read-only query

When using an MCP client, the Agent provider may receive query results returned by these tools. MCP keeps database execution on your computer; it does not prevent the Agent client from sending tool results to its configured model provider. Review the client and provider policies before use.

## Manual copy-and-paste fallback

The Agent step keeps a **Manual copy** section for clients that cannot use the API or MCP connection. Copy the project context, paste it into the Agent, then paste its strict JSON reply back into SQL Forge. This fallback can produce SQL suggestions, but it cannot call SQL Forge tools or inspect actual query results during its analysis.

## Importing and working with data

- CSV files must be UTF-8. The first row supplies column names; each filename (without `.csv`) becomes a table name.
- One SQLite file or multiple CSV files can be imported at a time. The combined import limit is 30 MB.
- CSV columns are stored as `TEXT` to preserve values such as identifiers with leading zeroes. Use explicit `CAST` for numeric calculations and define how blanks and `NULL` should be treated.
- SQL execution occurs in a browser Worker. The query runner returns at most 1,000 rows and stops a query after five seconds.
- Imported data stays in the current browser tab's memory. Refreshing or closing the tab clears it; re-import the source or restore an exported project.

## Export and data handling

Exporting a project downloads a JSON file containing a complete SQLite database copy, project name, business definitions, Agent analysis, current SQL, and saved queries. The restore limit is 45 MB. Project files are not encrypted. Check data access rights before sharing them.

Import history stores only the source filename/label, import time, source type, and table count in browser local storage. It does not store the imported file or query rows. Clearing browser storage removes this history.

The application does not automatically upload imported files. Live API mode sends the specific project context and query results needed by the Agent only after the user confirms each analysis. MCP clients can independently transmit tool results to their configured model providers.

The bundled example databases are synthetic demonstration data. The interface also loads its typography from Google Fonts, which sends ordinary font-request metadata such as the browser IP address to Google. These font requests do not include imported files or query results. The home-screen download card links to the public SQL Forge package host so users can download a newer copy.

## Package map

- `work/quagent/index.html` — SQL Forge interface
- `work/quagent/js/forge.js` — page flow, import/export, simulated collaboration, and API requests
- `work/quagent/js/forge-worker.js` — local SQLite database and query execution
- `work/quagent/js/forge-core.js` — CSV and project-file validation
- `work/quagent/agent-skill.md` — business-analysis workflow supplied to the API Agents and MCP clients
- `serve.py` — loopback-only static server and live API/tool router
- `mcp_server.py` — stdio MCP server for saved project files
- `work/quagent/vendor/` — bundled browser dependencies and their licenses
- `work/quagent/tests/` — unit tests

## Run the tests

Node.js is required for the test suite. From the package folder run:

```sh
node --test work/quagent/tests/forge.test.cjs work/quagent/tests/guard.test.mjs work/quagent/tests/compare.test.mjs work/quagent/tests/copy.test.mjs
```

The API modes require a valid provider key and an internet connection. The simulation and manual workflow work without either. SQL Forge is a learning and analysis workbench, not a production database service; it does not provide remote database connections, account management, encryption, or collaborative persistence.

The MCP/tool-routing safety tests use Python's built-in test runner:

```sh
python -m unittest discover -s work/quagent/tests -p "test_*.py"
```
