const $ = (id) => document.getElementById(id);
const SQL_WORKER_URL = "js/forge-worker.js?v=20261210-parallel-workers-v2";
let worker,
  seq = 0,
  pending = new Map(),
  schema = [],
  queries = [],
  logs = [],
  last = null,
  busy = false;
let currentStage = "home";
let agentResult = null;
let selectedSuggestion = null;
let localAgentService = false;
let agentApiAvailable = false;
let agentApiProvider = "";
let agentApiModel = "";
let localAgentApiBase = "";
let pendingApiQuestions = [];
let preserveParallelResultsNextRender = false;
const businessFields = [
  ["business-question", "业务问题"],
  ["business-decision", "决策用途"],
  ["business-scope", "分析范围"],
  ["business-metrics", "指标口径"],
  ["business-grain", "粒度与关联规则"],
];
const IMPORT_HISTORY_KEY = "sql-forge-import-history-v1";
function readImportHistory() {
  try {
    const value = JSON.parse(localStorage.getItem(IMPORT_HISTORY_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}
function recordImport(meta) {
  const entry = {
    name: String(meta.importLabel || meta.title || "SQL Forge 示例").slice(0, 180),
    type: String(meta.importKind || "示例数据").slice(0, 40),
    tables: schema.length,
    importedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(IMPORT_HISTORY_KEY, JSON.stringify([entry, ...readImportHistory()].slice(0, 30)));
  } catch { /* History is optional; imported data remains in memory. */ }
}
function renderImportHistory() {
  const box = $("import-history-list");
  box.replaceChildren();
  const entries = readImportHistory();
  $("clear-import-history").disabled = !entries.length;
  if (!entries.length) {
    const empty = document.createElement("p");
    empty.className = "forge-import-history-empty";
    empty.textContent = "还没有导入记录";
    box.append(empty);
    return;
  }
  for (const item of entries) {
    const row = document.createElement("article");
    row.className = "forge-import-history-entry";
    const name = document.createElement("strong");
    name.textContent = item.name || "未命名数据";
    const kind = document.createElement("span");
    kind.textContent = `${item.type || "数据"} · ${Number(item.tables) || 0} 张表`;
    const time = document.createElement("time");
    time.dateTime = item.importedAt || "";
    const date = new Date(item.importedAt);
    time.textContent = Number.isNaN(date.getTime()) ? "" : date.toLocaleString();
    row.append(name, time, kind);
    box.append(row);
  }
}
function readBusiness() {
  return Object.fromEntries(
    businessFields.map(([id, label]) => [label, $(id).value.trim()]),
  );
}
function businessNotes(business = readBusiness()) {
  return businessFields
    .map(([id, label]) => `${label}：${business[label] || "待确认"}`)
    .join("\n");
}
function syncBusinessNotes() {
  $("notes").value = businessNotes();
  const preview = $("business-json-preview");
  if (preview) preview.textContent = JSON.stringify(projectContextObject(), null, 2);
}
$("copy-business-json").addEventListener("click", async () => {
  const button = $("copy-business-json");
  try {
    await navigator.clipboard.writeText($("business-json-preview").textContent);
    button.textContent = "已复制";
  } catch {
    download("sqlf-project-context.json", $("business-json-preview").textContent);
    button.textContent = "已下载";
  }
  setTimeout(() => { button.textContent = "复制 JSON"; }, 1600);
});
function projectContextObject() {
  return {
    project_name: $("title").value.trim(),
    business: readBusiness(),
    tables: schema,
  };
}
function buildAgentContext() {
  syncBusinessNotes();
  return [
    "你是 SQL 分析助手。根据项目的业务问题、决策用途、范围、指标口径和 SQLite 表结构，先用两三句话复述分析目标，再给出 3 个由重要到次要的查询建议。每条建议都必须附一条只读 SQL。只使用 JSON 中真实存在的表和字段，不要臆造。SQL 只允许 SELECT 或 WITH。信息不足时说明需要向用户确认什么。",
    "严格返回 JSON，不要 Markdown 代码围栏。格式：{\"analysis\":\"对目标和关键口径的简短理解\",\"suggestions\":[{\"question\":\"要回答的问题\",\"reason\":\"该问题如何支持决策\",\"sql\":\"SELECT ...\"},{\"question\":\"...\",\"reason\":\"...\",\"sql\":\"SELECT ...\"},{\"question\":\"...\",\"reason\":\"...\",\"sql\":\"SELECT ...\"}]}",
    "项目配置 JSON：\n" + JSON.stringify(projectContextObject(), null, 2),
  ].join("\n\n");
}
function setStatus(message) {
  for (const id of ["status", "setup-status", "context-status"]) {
    const el = $(id);
    if (el) el.textContent = message;
  }
}
function goTo(stage) {
  currentStage = stage;
  for (const name of ["home", "setup", "context", "agent", "review", "analysis"])
    $("view-" + name).hidden = name !== stage;
  const stepper = document.querySelector(".forge-stepper");
  stepper.hidden = stage === "home";
  const active = {
    setup: "data",
    context: "context",
    agent: "agent",
    review: "review",
    analysis: "review",
  }[stage];
  document.querySelectorAll("[data-step-marker]").forEach((el) => {
    const marker = el.dataset.stepMarker;
    const order = { data: 1, context: 2, agent: 3, review: 4 };
    el.classList.toggle("is-active", marker === active);
    el.classList.toggle("is-complete", order[marker] < order[active]);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function closeSourceDialog() {
  const dialog = $("source-dialog");
  if (dialog.open) dialog.close();
}
function start() {
  worker = new Worker(SQL_WORKER_URL);
  worker.onmessage = ({ data: m }) => {
    const p = pending.get(m.id);
    if (p) {
      clearTimeout(p.timer);
      pending.delete(m.id);
      m.error ? p.reject(Error(m.error)) : p.resolve(m.out);
    }
  };
  worker.onerror = () => reset("执行线程出错，请重新加载数据");
}
function reset(reason) {
  worker.terminate();
  for (const p of pending.values()) {
    clearTimeout(p.timer);
    p.reject(Error(reason));
  }
  pending.clear();
  schema = [];
  start();
}
function rpc(cmd, args = {}) {
  return new Promise((resolve, reject) => {
    const id = ++seq;
    const timeout = cmd === "open" ? 15000 : cmd === "export" ? 30000 : 5000;
    const timer = setTimeout(
      () => reset("操作超时，已中止。请重新加载数据或恢复项目。"),
      timeout,
    );
    pending.set(id, { resolve, reject, timer });
    worker.postMessage({ id, cmd, ...args });
  });
}
function runSqlInIsolatedWorker(snapshot, sql) {
  return new Promise((resolve, reject) => {
    const isolated = new Worker(SQL_WORKER_URL);
    let stage = "open";
    let timer = setTimeout(() => {
      isolated.terminate();
      reject(Error("查询超时（5 秒）"));
    }, 20000);
    isolated.onmessage = ({ data: message }) => {
      if (message.error) {
        clearTimeout(timer);
        isolated.terminate();
        reject(Error(message.error));
        return;
      }
      if (stage === "open") {
        stage = "run";
        clearTimeout(timer);
        timer = setTimeout(() => {
          isolated.terminate();
          reject(Error("查询超时（5 秒）"));
        }, 5500);
        isolated.postMessage({ id: 2, cmd: "run", sql });
        return;
      }
      clearTimeout(timer);
      isolated.terminate();
      resolve(message.out);
    };
    isolated.onerror = () => {
      clearTimeout(timer);
      isolated.terminate();
      reject(Error("查询线程出错"));
    };
    const copy = snapshot.slice(0).buffer;
    isolated.postMessage({ id: 1, cmd: "open", buffer: copy }, [copy]);
  });
}
async function act(fn) {
  if (busy) return;
  busy = true;
  controls();
  try {
    await fn();
  } catch (e) {
    setStatus(e.message);
  } finally {
    busy = false;
    controls();
  }
}
function controls() {
  for (const id of ["demo", "delivery", "data-file", "project-file"])
    $(id).disabled = busy;
  for (const id of ["run", "plan", "save", "export"])
    $(id).disabled = busy || !schema.length;
  $("csv").disabled = busy || !last;
}
function download(name, data, type = "application/json") {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
function renderSchema(boxId = "schema") {
  const box = $(boxId);
  if (!box) return;
  box.replaceChildren();
  for (const t of schema) {
    const d = document.createElement("details"),
      s = document.createElement("summary"),
      ul = document.createElement("ul");
    s.textContent = t.name;
    for (const c of t.columns) {
      const li = document.createElement("li");
      li.textContent = c.name + " · " + c.type + (c.pk ? " · PK" : "");
      ul.append(li);
    }
    d.append(s, ul);
    box.append(d);
  }
}
function renderQueries() {
  const box = $("queries");
  box.replaceChildren();
  queries.forEach((q) => {
    const b = document.createElement("button");
    b.textContent = q.name;
    b.onclick = () => {
      $("sql").value = q.sql;
    };
    box.append(b);
  });
}
async function open(args, meta) {
  const next = await rpc("open", args);
  schema = next;
  recordImport(meta);
  queries = meta.queries || [];
  $("title").value = meta.title || "";
  const business = meta.business || {};
  for (const [id, label] of businessFields) $(id).value = business[label] || "";
  if (!meta.business && meta.notes && !meta.notes.trim().startsWith("{"))
    $("business-grain").value = meta.notes;
  syncBusinessNotes();
  $("sql").value = meta.sql || "";
  $("agent-response").value = "";
  $("agent-suggestions").replaceChildren();
  $("export-agent-analysis").hidden = true;
  agentResult = null;
  selectedSuggestion = null;
  last = null;
  logs = [];
  $("log").textContent = "尚无记录";
  $("result").textContent = "运行查询后，在这里检查结果。";
  renderSchema();
  renderSchema("analysis-schema");
  renderSchema("review-schema");
  renderQueries();
  $("analysis-title").textContent = meta.title || "SQL 工作台";
  setStatus("已载入 " + schema.length + " 张表。请先检查字段，再填写项目问题。");
  goTo("context");
}
async function run(cmd = "run") {
  const sql = $("sql").value;
  try {
    const r = await rpc(cmd, { sql });
    last = cmd === "run" ? r : null;
    const box = $("result");
    box.replaceChildren();
    const p = document.createElement("p");
    p.textContent =
      r.rows.length +
      " 行 · " +
      r.ms +
      " ms" +
      (r.truncated ? " · 结果已截断，导出仅含前 1000 行" : "");
    box.append(p);
    const table = document.createElement("table");
    const head = document.createElement("tr");
    r.columns.forEach((c) => {
      const th = document.createElement("th");
      th.textContent = c;
      head.append(th);
    });
    table.append(head);
    r.rows.forEach((row) => {
      const tr = document.createElement("tr");
      row.forEach((v) => {
        const td = document.createElement("td");
        td.textContent = v === null ? "NULL" : String(v);
        tr.append(td);
      });
      table.append(tr);
    });
    box.append(table);
    $("status").textContent = "执行完成，请结合业务口径复核结果。";
    logs.unshift({
      time: new Date().toISOString(),
      cmd,
      sql,
      rows: r.rows.length,
      truncated: r.truncated,
    });
  } catch (e) {
    last = null;
    $("result").textContent = e.message;
    logs.unshift({ cmd, sql, error: e.message });
    throw e;
  } finally {
    $("log").textContent = JSON.stringify(logs.slice(0, 20), null, 2);
  }
}
const sampleSQL = `WITH received AS (
 SELECT order_id, SUM(CAST(qty AS INTEGER)) AS received_qty
 FROM receipts GROUP BY order_id
)
SELECT o.order_id, o.part,
 CAST(o.ordered_qty AS INTEGER) AS ordered_qty,
 COALESCE(r.received_qty, 0) AS received_qty,
 CAST(o.ordered_qty AS INTEGER)-COALESCE(r.received_qty,0) AS outstanding
FROM purchase_orders o
LEFT JOIN received r ON o.order_id=r.order_id
ORDER BY o.order_id;`;
async function loadPartsDemo() {
  closeSourceDialog();
  return act(() =>
    open(
      {
        tables: [
          {
            name: "purchase_orders",
            columns: ["order_id", "part", "ordered_qty", "due_date"],
            rows: [
              ["PO-100", "电机", "100", "2026-12-05"],
              ["PO-200", "螺旋桨", "80", "2026-12-08"],
              ["PO-300", "电池", "50", "2026-12-10"],
            ],
          },
          {
            name: "receipts",
            columns: ["receipt_id", "order_id", "qty"],
            rows: [
              ["R1", "PO-100", "40"],
              ["R2", "PO-100", "20"],
              ["R3", "PO-200", "80"],
            ],
          },
        ],
      },
      {
        title: "备件采购 · 欠交核对",
        business: {
          业务问题: "哪些采购订单还没有收齐？每笔欠交多少？",
          决策用途: "确定供应商催交和备件补货的优先顺序",
          分析范围: "示例中的全部采购订单",
          指标口径: "欠交数量 = 订购数量 - 累计收货数量；本例不区分待检与可用库存",
          粒度与关联规则: "purchase_orders 每行一笔订单；receipts 每行一次收货；先按 order_id 汇总收货再关联",
        },
        sql: sampleSQL,
        queries: [{ name: "欠交核对", sql: sampleSQL }],
      },
    ),
  );
}
async function loadDeliveryDemo() {
  closeSourceDialog();
  return act(async () => {
    const res = await fetch("data/anticheat-demo.db.gz");
    if (!res.ok) throw Error("示例下载失败");
    const buffer = fflate.gunzipSync(new Uint8Array(await res.arrayBuffer()));
    const doc = await (await fetch("data/schema.json")).json();
    await open(
      { buffer },
      {
        title: "外卖业务 · 自由分析",
        business: {
          业务问题: "不同城市的订单量分别是多少？",
          决策用途: "比较城市规模，为运营资源安排提供参考",
          分析范围: "示例数据的完整日期范围",
          指标口径: "订单量 = orders 表中的订单行数",
          粒度与关联规则: "orders 每行一笔订单；当前查询按订单所在城市分组",
        },
        sql: "SELECT city, COUNT(*) AS orders FROM orders GROUP BY city;",
      },
    );
  });
}
$("demo").onclick = loadPartsDemo;
$("delivery").onclick = loadDeliveryDemo;
$("start-new").onclick = () => goTo("setup");
$("back-home").onclick = () => goTo("home");
$("choose-source").onclick = () => $("source-dialog").showModal();
$("own-data").onclick = () => {
  closeSourceDialog();
  $("privacy-ack").checked = false;
  $("privacy-continue").disabled = true;
  $("privacy-consent-dialog").showModal();
};
$("privacy-ack").addEventListener("change", (event) => {
  $("privacy-continue").disabled = !event.currentTarget.checked;
});
$("privacy-continue").addEventListener("click", () => {
  if (!$("privacy-ack").checked) return;
  $("privacy-consent-dialog").close();
  $("data-file").click();
});
$("restore-home").onclick = () => $("project-file").click();
$("restore-setup").onclick = () => $("project-file").click();
$("show-import-history").onclick = () => {
  renderImportHistory();
  $("import-history-dialog").showModal();
};
$("clear-import-history").onclick = () => {
  try { localStorage.removeItem(IMPORT_HISTORY_KEY); } catch { /* Optional history storage. */ }
  renderImportHistory();
};
document.querySelector(".forge-history-close").onclick = () => $("import-history-dialog").close();
$("back-import").onclick = () => goTo("setup");
$("back-context").onclick = () => goTo("context");
$("back-agent").onclick = () => goTo("agent");
$("back-context-analysis").onclick = () => goTo("review");
for (const [id] of businessFields) $(id).addEventListener("input", syncBusinessNotes);
$("title").addEventListener("input", syncBusinessNotes);
$("to-agent").onclick = () => {
  const business = readBusiness();
  if (!$("title").value.trim() || !business["业务问题"]) {
    $("context-status").textContent = "请填写项目名称和业务问题";
    return;
  }
  syncBusinessNotes();
  $("agent-context-preview").textContent = buildAgentContext();
  $("agent-response").value = "";
  $("agent-response-status").textContent = "";
  $("agent-suggestions").replaceChildren();
  $("export-agent-analysis").hidden = true;
  agentResult = null;
  selectedSuggestion = null;
  goTo("agent");
};
$("copy-agent-context").onclick = async () => {
  const text = buildAgentContext();
  try {
    await navigator.clipboard.writeText(text);
    $("agent-copy-status").textContent = "上下文已复制";
  } catch {
    download("sqlf-agent-context.txt", text, "text/plain");
    $("agent-copy-status").textContent = "已下载上下文文件";
  }
};
$("download-agent-context").onclick = () =>
  download("sqlf-agent-context.txt", buildAgentContext(), "text/plain");
function renderAgentSuggestions() {
  const box = $("agent-suggestions");
  box.replaceChildren();
  if (!agentResult) return;
  if (agentResult.analysis) {
    const analysis = document.createElement("p");
    analysis.className = "forge-help";
    analysis.textContent = agentResult.analysis;
    box.append(analysis);
  }
  const heading = document.createElement("h3");
  heading.textContent = "猜你想查";
  box.append(heading);
  agentResult.suggestions.forEach((item, index) => {
    const card = document.createElement("article");
    card.className = "forge-suggestion-card";
    const selectLabel = document.createElement("label");
    selectLabel.className = "forge-suggestion-select";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "forge-batch-select";
    checkbox.dataset.index = String(index);
    checkbox.setAttribute("aria-label", `选择并行验证：${item.question}`);
    const selectText = document.createElement("span");
    selectText.textContent = "加入并行验证";
    selectLabel.append(checkbox, selectText);
    const question = document.createElement("h4");
    question.textContent = item.question;
    const reason = document.createElement("p");
    reason.textContent = item.reason;
    const choose = document.createElement("button");
    choose.className = "forge-choice-link";
    choose.innerHTML = '<span>检查这条建议</span><span class="forge-choice-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M4 12h15m-6-6 6 6-6 6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
    choose.onclick = () => selectAgentSuggestion(item);
    card.append(selectLabel, question, reason, choose);
    box.append(card);
  });
  const batchActions = document.createElement("div");
  batchActions.className = "forge-suggestion-batch-actions";
  const batchStatus = document.createElement("span");
  batchStatus.id = "parallel-query-status";
  batchStatus.setAttribute("role", "status");
  const runSelected = document.createElement("button");
  runSelected.type = "button";
  runSelected.className = "primary";
  runSelected.textContent = "并行验证所选查询";
  runSelected.onclick = runSelectedSuggestionsInParallel;
  batchActions.append(runSelected, batchStatus);
  box.append(batchActions);
  const custom = document.createElement("section");
  custom.className = "forge-custom-question";
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "forge-custom-question-toggle";
  toggle.textContent = "没有看到你想查询的内容？";
  const form = document.createElement("div");
  form.className = "forge-custom-question-form";
  form.hidden = true;
  const input = document.createElement("textarea");
  input.id = "custom-analysis-question";
  input.rows = 2;
  input.placeholder = "写下你想回答的业务问题";
  const submit = document.createElement("button");
  submit.type = "button";
  submit.className = "primary";
  submit.textContent = agentApiAvailable ? "提交给 Agent" : "生成模拟建议";
  const status = document.createElement("p");
  status.id = "custom-question-status";
  status.setAttribute("role", "status");
  submit.onclick = () => submitCustomQuestion(input.value.trim(), status);
  toggle.onclick = () => {
    form.hidden = !form.hidden;
    if (!form.hidden) input.focus();
  };
  form.append(input, submit, status);
  custom.append(toggle, form);
  box.append(custom);
}
async function runSelectedSuggestionsInParallel() {
  const checks = [...$("agent-suggestions").querySelectorAll(".forge-batch-select:checked")];
  const selected = checks.map((checkbox) => agentResult.suggestions[Number(checkbox.dataset.index)]).filter(Boolean);
  const status = $("parallel-query-status");
  const runSelected = $("agent-suggestions").querySelector(".forge-suggestion-batch-actions button");
  if (!selected.length) {
    status.textContent = "先勾选至少一条查询建议";
    return;
  }
  let snapshot;
  if (runSelected) runSelected.disabled = true;
  try {
    snapshot = await rpc("export");
  } catch (error) {
    status.textContent = `无法准备只读数据库副本：${error.message}`;
    if (runSelected) runSelected.disabled = false;
    return;
  }
  const results = [];
  const concurrency = 3;
  for (let start = 0; start < selected.length; start += concurrency) {
    const batch = selected.slice(start, start + concurrency);
    status.textContent = `正在并行运行 ${Math.min(start + batch.length, selected.length)}/${selected.length} 条查询…`;
    const completed = await Promise.all(batch.map(async (item) => {
      try {
        const result = await runSqlInIsolatedWorker(snapshot, item.sql);
        return { item, result, error: "" };
      } catch (error) {
        return { item, result: null, error: error.message };
      }
    }));
    results.push(...completed);
  }
  const box = document.createElement("section");
  box.className = "forge-parallel-results";
  const heading = document.createElement("h3");
  heading.textContent = "并行查询结果";
  box.append(heading);
  const grid = document.createElement("div");
  grid.className = "forge-parallel-results-grid";
  results.forEach(({ item, result, error }) => {
    const card = document.createElement("article");
    const title = document.createElement("h4");
    title.textContent = item.question;
    const summary = document.createElement("p");
    summary.textContent = error ? `查询失败：${error}` : `${result.rows.length} 行 · ${result.ms} ms${result.truncated ? " · 结果已截断" : ""}`;
    const sql = document.createElement("pre");
    sql.textContent = item.sql;
    card.append(title, summary, sql);
    if (result && result.columns.length) {
      const table = document.createElement("table");
      const thead = document.createElement("thead");
      const head = document.createElement("tr");
      result.columns.slice(0, 6).forEach((column) => {
        const th = document.createElement("th");
        th.textContent = column;
        head.append(th);
      });
      thead.append(head);
      const tbody = document.createElement("tbody");
      result.rows.slice(0, 5).forEach((values) => {
        const row = document.createElement("tr");
        values.slice(0, 6).forEach((value) => {
          const cell = document.createElement("td");
          cell.textContent = value == null ? "NULL" : String(value);
          row.append(cell);
        });
        tbody.append(row);
      });
      table.append(thead, tbody);
      card.append(table);
    }
    grid.append(card);
  });
  box.append(grid);
  $("agent-suggestions").append(box);
  status.textContent = `已完成 ${results.filter((item) => !item.error).length}/${results.length} 条并行查询`;
  if (runSelected) runSelected.disabled = false;
}
function renderAgentToolTrace(entries, modeLabel) {
  const box = $("agent-tool-trace");
  box.replaceChildren();
  box.hidden = false;
  const heading = document.createElement("h2");
  heading.textContent = modeLabel;
  box.append(heading);
  const list = document.createElement("div");
  list.className = "forge-tool-trace-list";
  for (const item of entries) {
    const row = document.createElement("div");
    row.className = "forge-tool-trace-item";
    const role = document.createElement("b");
    role.textContent = item.phase || "Agent";
    const tool = document.createElement("strong");
    tool.textContent = item.tool || "tool";
    const description = document.createElement("span");
    description.textContent = item.purpose || item.summary || (item.rows == null ? "已读取" : `已检查 ${item.rows} 行结果`);
    const state = document.createElement("i");
    state.textContent = item.status === "needs revision" ? "需调整" : "完成";
    row.append(role, tool, description, state);
    list.append(row);
  }
  box.append(list);
}
const quoteSqlName = (name) => '"' + String(name).replace(/"/g, '""') + '"';
function demoAgentSuggestions() {
  const orders = schema.find((t) => t.name === "purchase_orders");
  const receipts = schema.find((t) => t.name === "receipts");
  const has = (table, names) => table && names.every((n) => table.columns.some((c) => c.name === n));
  if (has(orders, ["order_id", "part", "ordered_qty", "due_date"]) && has(receipts, ["order_id", "qty"])) {
    const outstanding = `WITH received AS (SELECT order_id, SUM(CAST(qty AS INTEGER)) AS received_qty FROM receipts GROUP BY order_id)
SELECT p.order_id, p.part, CAST(p.ordered_qty AS INTEGER)-COALESCE(r.received_qty,0) AS outstanding_qty
FROM purchase_orders p LEFT JOIN received r ON r.order_id=p.order_id
WHERE CAST(p.ordered_qty AS INTEGER)-COALESCE(r.received_qty,0)>0
ORDER BY outstanding_qty DESC;`;
    const late = `SELECT order_id, part, due_date FROM purchase_orders WHERE due_date < date('now') ORDER BY due_date;`;
    const byPart = `WITH received AS (SELECT order_id, SUM(CAST(qty AS INTEGER)) AS received_qty FROM receipts GROUP BY order_id)
SELECT p.part, SUM(CAST(p.ordered_qty AS INTEGER)-COALESCE(r.received_qty,0)) AS outstanding_qty
FROM purchase_orders p LEFT JOIN received r ON r.order_id=p.order_id
GROUP BY p.part ORDER BY outstanding_qty DESC;`;
    return [
      { question: "哪些采购订单存在欠交？", reason: "定位需要优先跟进的订单", sql: outstanding },
      { question: "哪些采购订单已经超过交期？", reason: "识别需要立即催交的订单", sql: late },
      { question: "各备件还有多少未交数量？", reason: "了解缺料风险集中在哪些备件", sql: byPart },
    ];
  }
  const table = schema[0];
  if (!table) throw Error("没有可用于演示的数据表");
  const t = quoteSqlName(table.name);
  const column = table.columns[0];
  const suggestions = [
    { question: `查看 ${table.name} 的记录`, reason: "先核对数据内容与表的粒度", sql: `SELECT * FROM ${t} LIMIT 20;` },
    { question: `${table.name} 有多少条记录？`, reason: "确认当前分析范围内的数据规模", sql: `SELECT COUNT(*) AS row_count FROM ${t};` },
  ];
  if (column) {
    const c = quoteSqlName(column.name);
    suggestions.push({ question: `按 ${column.name} 查看记录分布`, reason: "发现该字段中出现较多的类别", sql: `SELECT ${c}, COUNT(*) AS record_count FROM ${t} GROUP BY ${c} ORDER BY record_count DESC LIMIT 20;` });
  }
  return suggestions;
}
async function runSimulatedAgent(customQuestion = "") {
  if (!customQuestion) preserveParallelResultsNextRender = false;
  const button = $("simulate-agent");
  button.disabled = true;
  $("agent-api-message").textContent = "模拟 Agent 正在读取业务表单和本地数据……";
  try {
    const trace = [
      { phase: "Business Analyst", tool: "get_project_context", summary: "读取目标、指标和业务规则", status: "completed" },
      { phase: "Business Analyst", tool: "list_tables", summary: `识别 ${schema.length} 张数据表`, status: "completed" },
    ];
    for (const table of schema) {
      trace.push({ phase: "Business Analyst", tool: "describe_table", summary: `${table.name} · ${table.columns.length} 个字段`, status: "completed" });
    }
    const first = schema[0];
    if (first) {
      const sample = await rpc("run", { sql: `SELECT * FROM ${quoteSqlName(first.name)} LIMIT 5;` });
      trace.push({ phase: "Business Analyst", tool: "run_readonly_sql", purpose: "抽样查看记录粒度", rows: sample.rows.length, status: "completed" });
    }
    const suggestions = demoAgentSuggestions();
    if (customQuestion) {
      const table = schema[0];
      suggestions.push({
        question: customQuestion,
        reason: "模拟模式先读取首张表的样例；使用真实 API 时会由 Agent 按你的问题构建查询",
        sql: `SELECT * FROM ${quoteSqlName(table.name)} LIMIT 20;`,
      });
    }
    for (const item of suggestions) {
      const result = await rpc("run", { sql: item.sql });
      trace.push({ phase: "SQL Analyst", tool: "run_readonly_sql", purpose: item.question, rows: result.rows.length, status: "completed" });
    }
    const response = {
      analysis: `模拟业务分析 Agent 已读取“${$("title").value.trim()}”的业务目标与表结构；SQL Analyst 已在浏览器本地验证 ${suggestions.length} 条只读查询。${customQuestion ? "自定义问题在模拟模式下使用首张表样例查询展示交互；需要按语义生成 SQL 时请连接真实 Agent。" : ""}`,
      suggestions,
    };
    $("agent-response").value = JSON.stringify(response, null, 2);
    $("parse-agent-response").click();
    $("agent-response-status").textContent = `模拟演示 · 本地工具已完成 ${suggestions.length} 次 SQL 验证 · 未调用外部模型`;
    renderAgentToolTrace(trace, "模拟工具协作 · 查询在本地运行");
    $("agent-api-message").textContent = "模拟完成。切换到真实 API 前，可先检查工具调用记录和查询建议。";
  } catch (error) {
    preserveParallelResultsNextRender = false;
    $("agent-api-message").textContent = error.message;
  } finally {
    button.disabled = false;
  }
}
async function submitCustomQuestion(question, statusElement) {
  if (!question) {
    statusElement.textContent = "请先描述你想回答的问题";
    return;
  }
  if (agentApiAvailable) {
    pendingApiQuestions = [question];
    $("agent-api-consent-provider").textContent = `通过 ${agentApiProvider}（${agentApiModel}）分析：${question}`;
    $("agent-api-consent-question").hidden = true;
    $("agent-api-consent").showModal();
    return;
  }
  statusElement.textContent = "模拟 Agent 正在准备查询…";
  preserveParallelResultsNextRender = true;
  await runSimulatedAgent(question);
}
async function refreshAgentApiStatus() {
  try {
    let status = null;
    for (const base of ["", "http://127.0.0.1:8773", "http://127.0.0.1:8774"]) {
      try {
        const response = await fetch(`${base}/api/status`, { cache: "no-store" });
        if (!response.ok) continue;
        status = await response.json();
        localAgentApiBase = base;
        break;
      } catch { /* Try the bundled local companion service next. */ }
    }
    if (!status) throw Error("local API unavailable");
    localAgentService = true;
    agentApiAvailable = Boolean(status.available);
    agentApiProvider = status.provider || "";
    agentApiModel = status.model || "";
    if (status.base_url) $("api-base-url").value = status.base_url;
    $("connect-api").disabled = false;
    $("run-agent-api").disabled = !agentApiAvailable;
    $("run-agent-api").textContent = agentApiAvailable ? `运行 ${agentApiProvider}` : "连接 API 后运行";
    $("agent-api-message").textContent = agentApiAvailable
      ? `已配置 ${agentApiProvider} · ${agentApiModel} · API 密钥仅保存在本地服务内存`
      : "本地服务已就绪；选择提供方并填写 API key，即可运行双 Agent 工具协作";
  } catch {
    localAgentService = false;
    agentApiAvailable = false;
    $("connect-api").disabled = false;
    $("run-agent-api").disabled = true;
    $("agent-api-message").textContent = "网页预览可模拟工具协作。真实连接需在下载包目录运行 python serve.py，然后刷新本页";
  }
}
$("api-provider").addEventListener("change", () => {
  const model = $("api-model");
  const defaults = { anthropic: "claude-sonnet-4-20250514", openai: "gpt-4.1-mini" };
  $("api-base-url").value = $("api-provider").value === "anthropic" ? "https://api.anthropic.com" : "https://api.openai.com/v1";
  if (!model.value || Object.values(defaults).includes(model.value)) model.value = defaults[$("api-provider").value];
  model.placeholder = `例如 ${defaults[$("api-provider").value]}`;
  if (!agentApiAvailable) return;
  const selected = $("api-provider").value === "anthropic" ? "Anthropic API" : "OpenAI API";
  const changed = selected !== agentApiProvider;
  $("run-agent-api").disabled = changed;
  if (changed) $("agent-api-message").textContent = `当前已配置 ${agentApiProvider}；切换服务商后请重新输入对应 API key`;
});
$("connect-api").onclick = async () => {
  const key = $("api-key").value.trim();
  if (!key) {
    $("agent-api-message").textContent = "请先填写 API key";
    return;
  }
  if (!localAgentService) {
    $("agent-api-message").textContent = "真实 API 尚未连接：请在下载包目录运行 python serve.py，再刷新本页。API key 尚未发送，也未保存";
    return;
  }
  const button = $("connect-api");
  button.disabled = true;
  button.textContent = "验证连接中…";
  $("agent-api-message").textContent = "正在验证 API key 与模型服务；此步骤不会发送项目数据";
  try {
    const response = await fetch(`${localAgentApiBase}/api/config`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider: $("api-provider").value, api_key: key, model: $("api-model").value.trim(), base_url: $("api-base-url").value.trim() }),
    });
    const result = await response.json();
    if (!response.ok) throw Error(result.error || "API 配置失败");
    $("api-key").value = "";
    await refreshAgentApiStatus();
  } catch (error) {
    $("agent-api-message").textContent = error.message;
  } finally {
    button.textContent = "连接 API";
    button.disabled = !localAgentService;
  }
};
$("simulate-agent").onclick = () => runSimulatedAgent();
$("run-agent-api").onclick = () => {
  pendingApiQuestions = [];
  $("agent-api-consent-provider").textContent = `将通过 ${agentApiProvider}（${agentApiModel}）运行业务分析与 SQL 分析 Agent。`;
  $("agent-api-consent-question").hidden = true;
  $("agent-api-consent").showModal();
};
$("cancel-api-send").onclick = () => $("agent-api-consent").close();
$("confirm-api-send").onclick = async () => {
  $("agent-api-consent").close();
  const button = $("run-agent-api");
  button.disabled = true;
  $("agent-api-message").textContent = "Agent 正在调用本地只读工具；必要查询结果将发给已配置的模型……";
  try {
    const bytes = await rpc("export");
    let raw = "";
    for (let i = 0; i < bytes.length; i += 8192) raw += String.fromCharCode(...bytes.slice(i, i + 8192));
    const response = await fetch(`${localAgentApiBase}/api/agent`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ project: projectContextObject(), database: btoa(raw), custom_questions: pendingApiQuestions }),
    });
    const result = await response.json();
    if (!response.ok) throw Error(result.error || "Agent 分析失败");
    $("agent-response").value = result.content;
    preserveParallelResultsNextRender = pendingApiQuestions.length > 0;
    $("parse-agent-response").click();
    renderAgentToolTrace(result.trace || [], `真实工具协作 · ${result.provider} · ${result.model}`);
    $("agent-api-message").textContent = "业务分析 Agent 与 SQL Analyst 已完成协作；检查建议后再进入工作台";
    pendingApiQuestions = [];
  } catch (error) {
    $("agent-api-message").textContent = error.message;
  } finally {
    await refreshAgentApiStatus();
  }
};
refreshAgentApiStatus();
$("parse-agent-response").onclick = () => {
  const box = $("agent-suggestions");
  const previousResults = preserveParallelResultsNextRender
    ? [...box.querySelectorAll(".forge-parallel-results")]
    : [];
  preserveParallelResultsNextRender = false;
  const raw = $("agent-response").value.trim();
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  try {
    const parsed = JSON.parse(fenced ? fenced[1].trim() : raw);
    if (!Array.isArray(parsed.suggestions) || !parsed.suggestions.length)
      throw Error("missing suggestions");
    const suggestions = parsed.suggestions.filter(x => x && x.question && x.sql).slice(0, 5).map(x => ({
      question: String(x.question).trim(),
      reason: String(x.reason || "").trim(),
      sql: String(x.sql).trim(),
    }));
    if (!suggestions.length) throw Error("missing question/sql");
    agentResult = { analysis: String(parsed.analysis || ""), suggestions };
    renderAgentSuggestions();
    const custom = $("agent-suggestions").querySelector(".forge-custom-question");
    previousResults.forEach((section) => box.insertBefore(section, custom));
    $("agent-response-status").textContent = "已识别 " + suggestions.length + " 条建议";
    $("export-agent-analysis").hidden = false;
  } catch {
    agentResult = null;
    $("agent-response-status").textContent = "回复格式未识别，请按上下文提示返回 JSON";
  }
};
function renderReviewBusiness() {
  const box = $("review-context");
  box.replaceChildren();
  Object.entries(readBusiness()).forEach(([label, value]) => {
    if (!value) return;
    const row = document.createElement("div"); row.className = "forge-review-row";
    const key = document.createElement("b"); key.textContent = label;
    const text = document.createElement("p"); text.textContent = value;
    row.append(key, text); box.append(row);
  });
}
function selectAgentSuggestion(item) {
  selectedSuggestion = item;
  $("review-title").textContent = $("title").value.trim();
  $("review-question").textContent = item.question;
  $("review-reason").textContent = item.reason;
  $("review-sql-editor").value = item.sql;
  $("review-confirm").checked = false;
  $("enter-workbench").disabled = true;
  renderReviewBusiness(); renderSchema("review-schema"); goTo("review");
}
$("review-sql-editor").addEventListener("input", () => {
  if (selectedSuggestion) selectedSuggestion.sql = $("review-sql-editor").value;
});
$("review-confirm").addEventListener("change", e => { $("enter-workbench").disabled = !e.currentTarget.checked; });
$("enter-workbench").onclick = () => {
  if (!selectedSuggestion || !$("review-confirm").checked) return;
  $("sql").value = $("review-sql-editor").value;
  queries = [{ name: selectedSuggestion.question, sql: $("sql").value }];
  $("analysis-title").textContent = $("title").value.trim();
  $("notes-summary").textContent = businessNotes();
  renderQueries(); goTo("analysis");
};
$("export-agent-analysis").onclick = () => {
  if (!agentResult) return;
  const report = ["SQL Forge · Agent 分析记录", "项目：" + $("title").value.trim(), "\n业务口径：\n" + businessNotes(), "\nAgent 分析：\n" + agentResult.analysis, "\n猜你想查：\n" + agentResult.suggestions.map((x, i) => `${i + 1}. ${x.question}\n${x.reason}\n${x.sql}`).join("\n\n")].join("\n");
  download("sqlf-agent-analysis.txt", report, "text/plain");
};
$("new-project").onclick = () => {
  if (!confirm("开始新项目？未导出的查询和说明会丢失。")) return;
  reset("项目已重置");
  schema = [];
  queries = [];
  logs = [];
  last = null;
  $("title").value = "我的 SQL 项目";
  for (const [id] of businessFields) $(id).value = "";
  $("notes").value = "";
  $("sql").value = "";
  $("agent-response").value = "";
  $("agent-suggestions").replaceChildren();
  agentResult = null;
  selectedSuggestion = null;
  $("review-confirm").checked = false;
  $("result").innerHTML = '<p class="forge-empty">运行查询后，在这里检查结果。</p>';
  renderSchema();
  renderSchema("analysis-schema");
  renderQueries();
  $("analysis-title").textContent = "SQL 工作台";
  $("notes-summary").textContent = "";
  goTo("setup");
  setStatus("选择一个示例，或导入你自己的数据。");
};
$("data-file").onchange = () =>
  act(async () => {
    const files = [...$("data-file").files];
    if (!files.length) return;
    if (files.reduce((n, f) => n + f.size, 0) > 30 * 1024 * 1024)
      throw Error("本版单次导入上限 30 MB");
    if (files.every((f) => /\.csv$/i.test(f.name))) {
      const tables = [];
      for (const f of files)
        tables.push({
          name: f.name.replace(/\.csv$/i, ""),
          ...ForgeCore.csv(await f.text()),
        });
      await open(
        { tables },
        {
          title: "我的 CSV 业务",
          importLabel: files.map((file) => file.name).join(", "),
          importKind: "CSV",
          notes: "请确认每张表的粒度、关联键和指标口径。CSV 按 TEXT 保存。",
        },
      );
    } else {
      if (files.length !== 1)
        throw Error("一次导入一个 SQLite 文件，或多份 CSV");
      await open(
        { buffer: await files[0].arrayBuffer() },
        { title: files[0].name, importLabel: files[0].name, importKind: "SQLite", notes: "请补充业务口径。" },
      );
    }
    $("data-file").value = "";
  });
$("project-file").onchange = () =>
  act(async () => {
    const f = $("project-file").files[0];
    if (!f) return;
    if (f.size > 45 * 1024 * 1024) throw Error("项目文件超过 45 MB");
    const p = ForgeCore.project(JSON.parse(await f.text()));
    const bytes = Uint8Array.from(atob(p.database), (c) => c.charCodeAt(0));
    await open({ buffer: bytes }, { ...p, importLabel: f.name, importKind: "项目恢复" });
    for (const [id, label] of businessFields) $(id).value = (p.business || {})[label] || "";
    $("analysis-title").textContent = p.title || "SQL 工作台";
  $("notes-summary").textContent = businessNotes(p.business || {});
    goTo("analysis");
    $("project-file").value = "";
  });
$("run").onclick = () => act(() => run());
$("plan").onclick = () => act(() => run("plan"));
$("save").onclick = () => {
  const name = prompt("查询名称");
  if (name && $("sql").value.trim()) {
    queries.push({ name, sql: $("sql").value });
    renderQueries();
    $("status").textContent = "查询已保存在当前项目中，请导出项目以保留。";
  }
};
$("export").onclick = () =>
  act(async () => {
    const bytes = await rpc("export");
    let raw = "";
    for (let i = 0; i < bytes.length; i += 8192)
      raw += String.fromCharCode(...bytes.slice(i, i + 8192));
    download(
      "sqlf-project.json",
      JSON.stringify({
        format: "sqlf-project",
        version: 1,
        title: $("title").value,
        notes: businessNotes(),
        business: readBusiness(),
        agentResponse: agentResult,
        sql: $("sql").value,
        queries,
        database: btoa(raw),
      }),
    );
    $("project-export-dialog").showModal();
  });
document.querySelector(".forge-export-close").addEventListener("click", () => {
  $("project-export-dialog").close();
});
$("csv").onclick = () => {
  if (!last) return;
  const esc = (v) => {
    let s = v === null ? "" : String(v);
    if (/^[=+@-]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  };
  download(
    "query-result.csv",
    "\uFEFF" +
      [last.columns, ...last.rows]
        .map((r) => r.map(esc).join(","))
        .join("\r\n"),
    "text/csv",
  );
};
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.querySelectorAll(".forge-magnetic").forEach((el) => {
    el.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") return;
      const rect = el.getBoundingClientRect();
      const strength = el.classList.contains("forge-download-card") ? 4 : 2.5;
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      el.style.setProperty("--mag-x", `${(x - 0.5) * strength}px`);
      el.style.setProperty("--mag-y", `${(y - 0.5) * strength}px`);
      el.style.setProperty("--pointer-x", `${x * 100}%`);
      el.style.setProperty("--pointer-y", `${y * 100}%`);
    });
    el.addEventListener("pointerleave", () => {
      el.style.setProperty("--mag-x", "0px");
      el.style.setProperty("--mag-y", "0px");
    });
  });
}
const restoreTip = $("restore-tip");
$("restore-setup").addEventListener("pointerenter", () => {
  restoreTip.classList.add("is-visible");
});
$("restore-setup").addEventListener("pointermove", (event) => {
  const rect = restoreTip.getBoundingClientRect();
  const left = Math.max(8, Math.min(event.clientX + 9, window.innerWidth - rect.width - 8));
  const top = Math.max(8, Math.min(event.clientY + 9, window.innerHeight - rect.height - 8));
  restoreTip.style.left = `${left}px`;
  restoreTip.style.top = `${top}px`;
});
$("restore-setup").addEventListener("pointerleave", () => {
  restoreTip.classList.remove("is-visible");
});
$("restore-setup").addEventListener("focus", () => {
  restoreTip.classList.add("is-visible", "is-focused");
});
$("restore-setup").addEventListener("blur", () => {
  restoreTip.classList.remove("is-visible", "is-focused");
});
// Export explicitly before closing; a beforeunload dialog can cancel Blob downloads.
start();
controls();
