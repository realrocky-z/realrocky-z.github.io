(function (root) {
  function csv(text) {
    text = text.replace(/^\uFEFF/, "");
    const rows = [];
    let row = [],
      cell = "",
      quoted = false,
      closed = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c === '"') {
          if (text[i + 1] === '"') {
            cell += '"';
            i++;
          } else {
            quoted = false;
            closed = true;
          }
        } else cell += c;
      } else if (c === '"') {
        if (cell || closed) throw Error("CSV 引号位置无效");
        quoted = true;
      } else if (c === "," || c === "\n" || c === "\r") {
        row.push(cell);
        cell = "";
        closed = false;
        if (c !== ",") {
          if (c === "\r" && text[i + 1] === "\n") i++;
          rows.push(row);
          row = [];
        }
      } else {
        if (closed) throw Error("CSV 引号后有非法字符");
        cell += c;
      }
    }
    if (quoted) throw Error("CSV 引号未闭合");
    if (cell || row.length || closed) rows.push([...row, cell]);
    if (!rows.length) throw Error("CSV 为空");
    const columns = rows.shift().map((s) => s.trim());
    if (
      columns.some((x) => !x) ||
      new Set(columns.map((x) => x.toLowerCase())).size !== columns.length
    )
      throw Error("列名为空或重复");
    if (rows.some((r) => r.length !== columns.length))
      throw Error("CSV 每行的列数必须与表头一致");
    return { columns, rows };
  }
  function project(p) {
    if (
      !p ||
      p.format !== "sqlf-project" ||
      p.version !== 1 ||
      typeof p.database !== "string" ||
      typeof p.title !== "string" ||
      typeof p.notes !== "string" ||
      typeof p.sql !== "string" ||
      !Array.isArray(p.queries) ||
      p.queries.some(
        (q) => typeof q.name !== "string" || typeof q.sql !== "string",
      )
    )
      throw Error("不支持的项目格式或字段缺失");
    return p;
  }
  const api = { csv, project };
  if (typeof module === "object") module.exports = api;
  else root.ForgeCore = api;
})(typeof self === "undefined" ? globalThis : self);
