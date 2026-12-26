export const KIND_LABEL = { exact: 'Exact', partial: 'Partial' };

export function groupBySite(matches) {
  const groups = new Map();
  for (const match of matches) {
    if (!groups.has(match.site)) groups.set(match.site, []);
    groups.get(match.site).push(match);
  }
  return [...groups].map(([site, matches]) => ({ site, matches }));
}

// A leading = + - @ would run as a formula in a spreadsheet, and titles come from strangers' pages.
const cell = value => {
  const text = String(value ?? '');
  return `"${(/^[=+\-@\t\r]/.test(text) ? "'" + text : text).replaceAll('"', '""')}"`;
};

export function toCsv(matches) {
  const rows = matches.map(m => [m.site, KIND_LABEL[m.kind], m.title, m.pageUrl, m.imageUrl]);
  return [['Website', 'Match', 'Page title', 'Page address', 'Image address'], ...rows]
    .map(row => row.map(cell).join(','))
    .join('\r\n');
}
