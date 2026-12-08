const $ = (id) => document.getElementById(id);
let worker,
  seq = 0,
  pending = new Map(),
  schema = [],
  queries = [],
  logs = [],
  last = null,
  busy = false;
function start() {
  worker = new Worker("js/forge-worker.js");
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
    const timer = setTimeout(
      () => reset("操作超时，已中止。请重新加载数据或恢复项目。"),
      cmd === "open" ? 15000 : 5000,
    );
    pending.set(id, { resolve, reject, timer });
    worker.postMessage({ id, cmd, ...args });
  });
}
async function act(fn) {
  if (busy) return;
  busy = true;
  controls();
  try {
    await fn();
  } catch (e) {
    $("status").textContent = e.message;
  } finally {
    busy = false;
    controls();
  }
}
function controls() {
  for (const id of ["demo", "delivery", "data-file", "project-file"])
    $(id).disabled = busy;
  for (const id of ["run", "plan", "save", "export", "context"])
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
function renderSchema() {
  const box = $("schema");
  box.replaceChildren();
  for (const t of schema) {
    const d = document.createElement("details"),
      s = document.createElement("summary"),
      b = document.createElement("button"),
      ul = document.createElement("ul");
    s.textContent = t.name;
    b.textContent = "预览 20 行";
    b.onclick = () => {
      if (busy) return;
      $("sql").value =
        'SELECT * FROM "' + t.name.replace(/"/g, '""') + '" LIMIT 20;';
      act(() => run());
    };
    for (const c of t.columns) {
      const li = document.createElement("li");
      li.textContent = c.name + " · " + c.type + (c.pk ? " · PK" : "");
      ul.append(li);
    }
    d.append(s, b, ul);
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
  queries = meta.queries || [];
  $("title").value = meta.title;
  $("notes").value = meta.notes || "";
  $("sql").value = meta.sql || "";
  last = null;
  logs = [];
  $("log").textContent = "尚无记录";
  $("result").textContent = "数据已加载。运行查询后在此查看结果。";
  renderSchema();
  renderQueries();
  $("status").textContent = "已加载 " + schema.length + " 张表 · " + meta.title;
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
$("demo").onclick = () =>
  act(() =>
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
        notes:
          "合成业务数据。一行一条采购订单明细；receipts 一行一次收货。先按 order_id 汇总收货，再 LEFT JOIN，保留未收货订单。欠交=订购-累计收货。本例不区分待检与可用库存。预期欠交：40、0、50。原始订购合计230，收货140，欠交90。",
        sql: sampleSQL,
        queries: [{ name: "欠交核对", sql: sampleSQL }],
      },
    ),
  );
$("delivery").onclick = () =>
  act(async () => {
    const res = await fetch("data/anticheat-demo.db.gz");
    if (!res.ok) throw Error("示例下载失败");
    const buffer = fflate.gunzipSync(new Uint8Array(await res.arrayBuffer()));
    const doc = await (await fetch("data/schema.json")).json();
    await open(
      { buffer },
      {
        title: "外卖业务 · 自由分析",
        notes: JSON.stringify(doc, null, 2),
        sql: "SELECT city, COUNT(*) AS orders FROM orders GROUP BY city;",
      },
    );
  });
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
          notes: "请确认每张表的粒度、关联键和指标口径。CSV 按 TEXT 保存。",
        },
      );
    } else {
      if (files.length !== 1)
        throw Error("一次导入一个 SQLite 文件，或多份 CSV");
      await open(
        { buffer: await files[0].arrayBuffer() },
        { title: files[0].name, notes: "请补充业务口径。" },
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
    await open({ buffer: bytes }, p);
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
        notes: $("notes").value,
        sql: $("sql").value,
        queries,
        database: btoa(raw),
      }),
    );
    $("status").textContent = "项目已导出。可在新窗口点击“恢复项目”验证。";
  });
$("context").onclick = () =>
  download(
    "agent-context.txt",
    "请基于以下表结构和业务口径起草 SQLite 只读查询，并说明关联粒度和验证方式。不要把推断当作已确认口径。\n\n" +
      $("title").value +
      "\n" +
      $("notes").value +
      "\n\n" +
      JSON.stringify(schema, null, 2),
    "text/plain",
  );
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
// Export explicitly before closing; a beforeunload dialog can cancel Blob downloads.
start();
controls();
