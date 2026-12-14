importScripts("../vendor/sql-wasm.js", "guard.js");
let db;
const ready = initSqlJs({
  locateFile: (f) => new URL("../vendor/" + f, self.location.href).href,
});
const quote = (s) => '"' + String(s).replace(/"/g, '""') + '"';

function createTable(target, t) {
  if (
    !t.name ||
    !t.columns.length ||
    new Set(t.columns.map((x) => x.toLowerCase())).size !== t.columns.length
  )
    throw Error("表名或列名重复/为空");
  target.run(
    "CREATE TABLE " +
      quote(t.name) +
      " (" +
      t.columns.map((c) => quote(c) + " TEXT").join(",") +
      ")",
  );
  const stmt = target.prepare(
    "INSERT INTO " +
      quote(t.name) +
      " VALUES (" +
      t.columns.map(() => "?").join(",") +
      ")",
  );
  try {
    for (const row of t.rows) {
      if (row.length !== t.columns.length) throw Error("CSV 列数不一致");
      stmt.run(row);
    }
  } finally {
    stmt.free();
  }
}

function readSchema(target) {
  const tables = target.exec(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
  )[0];
  return (tables ? tables.values : []).map(([name]) => ({
    name,
    columns: target
      .exec("PRAGMA table_info(" + quote(name) + ")")[0]
      .values.map((r) => ({ name: r[1], type: r[2], pk: r[5] })),
  }));
}

self.onmessage = async ({ data: m }) => {
  try {
    const SQL = await ready;
    let out;
    if (m.cmd === "open") {
      const next = m.buffer
        ? new SQL.Database(new Uint8Array(m.buffer))
        : new SQL.Database();
      try {
        if (m.tables) {
          next.run("BEGIN");
          for (const t of m.tables) createTable(next, t);
          next.run("COMMIT");
        }
        next.exec("SELECT name FROM sqlite_master");
        next.run("PRAGMA query_only=ON");
      } catch (e) {
        next.close();
        throw e;
      }
      if (db) db.close();
      db = next;
      out = readSchema(db);
    } else if (!db) {
      throw Error("请先加载数据");
    } else if (m.cmd === "addTables") {
      db.run("PRAGMA query_only=OFF");
      try {
        db.run("BEGIN");
        for (const t of m.tables || []) createTable(db, t);
        db.run("COMMIT");
      } catch (error) {
        try {
          db.run("ROLLBACK");
        } catch (_) {
          /* 回滚失败时保留原库 */
        }
        throw Error("追加失败：" + error.message);
      } finally {
        db.run("PRAGMA query_only=ON");
      }
      out = readSchema(db);
    } else if (m.cmd === "export") {
      out = db.export();
      db.run("PRAGMA query_only=ON");
    } else if (m.cmd === "run" || m.cmd === "plan") {
      const g = QuagentGuard.guard(m.sql);
      if (!g.ok) throw Error(g.error);
      const stmt = db.prepare(
        m.cmd === "plan" && !/^\s*EXPLAIN\b/i.test(g.sql)
          ? "EXPLAIN QUERY PLAN " + g.sql
          : g.sql,
      );
      const start = performance.now();
      try {
        const columns = stmt.getColumnNames(),
          rows = [];
        while (rows.length < 1001 && stmt.step()) rows.push(stmt.get());
        out = {
          columns,
          rows: rows.slice(0, 1000),
          truncated: rows.length > 1000,
          ms: Math.round(performance.now() - start),
        };
      } finally {
        stmt.free();
      }
    } else {
      throw Error("未知操作");
    }
    if (m.cmd === "export") self.postMessage({ id: m.id, out }, [out.buffer]);
    else self.postMessage({ id: m.id, out });
  } catch (e) {
    self.postMessage({ id: m.id, error: e.message });
  }
};
