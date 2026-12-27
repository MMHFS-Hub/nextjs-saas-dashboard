type Row = Record<string, string | number>;

/**
 * Turns rows into a CSV file that Excel and Google Sheets can open.
 * Texts that start like a formula get a quote in front, so a spreadsheet never
 * runs something that a customer typed into a form.
 */
export function toCsv(rows: Row[]): string {
  if (rows.length === 0) return "";

  const columns = Object.keys(rows[0]);
  const lines = rows.map((row) => columns.map((column) => cell(row[column])));

  return [columns.map(cell), ...lines]
    .map((line) => line.join(","))
    .join("\r\n");
}

export function cell(value: string | number): string {
  if (typeof value === "number") return String(value);

  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;

  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function downloadCsv(fileName: string, rows: Row[]) {
  // The first character tells Excel that the file is UTF-8.
  const file = new Blob(["\uFEFF", toCsv(rows)], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(file);

  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();

  URL.revokeObjectURL(url);
}
