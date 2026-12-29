/** Client-side CSV of rows already on screen. Cells that look like formulas are defused. */
export function toCsvFile(name: string, rows: string[][]) {
  const csv = rows
    .map((r) =>
      r.map((c) => `"${(/^[=+\-@]/.test(c) ? `'${c}` : c).replaceAll('"', '""')}"`).join(','),
    )
    .join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv' }));
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  URL.revokeObjectURL(url);
}
