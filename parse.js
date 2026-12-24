// Parser for SCB surname CSV (long: name,year,count | wide: name,year1,year2,...).
(function (root) {
  function splitLine(line, delim) {
    const out = [];
    let cur = '';
    let q = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (q) {
        if (c === '"') {
          if (line[i + 1] === '"') { cur += '"'; i++; } else q = false;
        } else cur += c;
      } else if (c === '"') q = true;
      else if (c === delim) { out.push(cur); cur = ''; }
      else cur += c;
    }
    out.push(cur);
    return out;
  }

  function toCount(v) {
    let s = String(v).replace(/[\s\u00a0]/g, '');
    if (/^\d{1,3}([,.]\d{3})+$/.test(s)) s = s.replace(/[,.]/g, '');
    if (!/^\d+$/.test(s)) return null;
    return parseInt(s, 10);
  }

  // Returns { years: number[], rows: Map<name, Map<year, count>> }.
  function parseCsv(text) {
    text = text.replace(/^\uFEFF/, '');
    const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '');
    if (lines.length < 2) throw new Error('The file has no data rows.');
    const delim = [',', ';', '\t'].reduce((best, d) => ((lines[0].split(d).length > lines[0].split(best).length) ? d : best), ',');
    const header = splitLine(lines[0], delim);
    const yearCols = header.map((h, i) => [h.trim(), i]).filter(([h]) => /^(19|20)\d\d$/.test(h));
    const rows = new Map();
    const yearSet = new Set();
    const add = (name, year, count) => {
      if (count === null || !name) return;
      yearSet.add(year);
      let m = rows.get(name);
      if (!m) rows.set(name, (m = new Map()));
      m.set(year, (m.get(year) || 0) + count);
    };

    if (yearCols.length >= 2) {
      for (let i = 1; i < lines.length; i++) {
        const f = splitLine(lines[i], delim);
        for (const [h, c] of yearCols) add(f[0].trim(), +h, toCount(f[c] ?? ''));
      }
    } else {
      for (let i = 1; i < lines.length; i++) {
        const f = splitLine(lines[i], delim);
        if (f.length < 3) continue;
        const year = parseInt(f[1], 10);
        if (!(year >= 1800 && year <= 2200)) continue;
        add(f[0].trim(), year, toCount(f[f.length - 1]));
      }
    }
    if (!rows.size) throw new Error('No surname/year/count rows found. Expected columns: surname, year, count.');
    return { years: [...yearSet].sort((a, b) => a - b), rows };
  }

  const api = { parseCsv, splitLine };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ParseCsv = api;
})(typeof self !== 'undefined' ? self : this);
