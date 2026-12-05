export const shortId = (value) => String(value || "").slice(-8) || "—";
export function toCsv(headers, rows) {
  const quote = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  return [headers, ...rows].map((row) => row.map(quote).join(",")).join("\n");
}
export function parseCsv(text) {
  const rows = String(text || "").trim().split(/\r?\n/).filter(Boolean).map((line) => {
    const values = []; let value = ""; let quoted = false;
    for (let i = 0; i < line.length; i += 1) {
      if (line[i] === '"' && line[i + 1] === '"') { value += '"'; i += 1; }
      else if (line[i] === '"') quoted = !quoted;
      else if (line[i] === "," && !quoted) { values.push(value.trim()); value = ""; }
      else value += line[i];
    }
    values.push(value.trim()); return values;
  });
  return { headers: rows.shift() || [], rows };
}
