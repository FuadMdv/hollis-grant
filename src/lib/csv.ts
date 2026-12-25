/** A cell that starts with one of these runs as a formula when a spreadsheet opens the file. */
const FORMULA_START = /^[=+\-@\t\r]/;

function cell(value: string) {
  const safe = FORMULA_START.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCsv(rows: string[][]) {
  return rows.map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";
}
