(function () {
  const { CATS, classify, setLookup } = Classify;
  const $ = (id) => document.getElementById(id);
  const MAX_ROWS = 500;

  let data = null; // { years, names: [{name, cat, counts[]}], totals[cat][yearIdx] }
  let selectedCat = null;

  function setStatus(msg, isError) {
    $('status').textContent = msg;
    $('status').className = isError ? 'error' : '';
  }

  function build(parsed) {
    const years = parsed.years;
    const catIdx = Object.fromEntries(CATS.map((c, i) => [c.id, i]));
    const totals = CATS.map(() => new Array(years.length).fill(0));
    const names = [];
    for (const [name, byYear] of parsed.rows) {
      const cat = classify(name);
      const counts = years.map((y) => byYear.get(y) || 0);
      counts.forEach((n, i) => { totals[catIdx[cat]][i] += n; });
      names.push({ name, cat, counts });
    }
    return { years, names, totals };
  }

  function shares(yi) {
    const t = data.totals.map((row) => row[yi]);
    const sum = t.reduce((a, b) => a + b, 0);
    return { pct: t.map((v) => (sum ? (v / sum) * 100 : 0)), counts: t, sum };
  }

  function nonSwedish(pct) {
    return pct.reduce((a, p, i) => (CATS[i].id === 'sv' || CATS[i].id === 'unc' ? a : a + p), 0);
  }

  function render() {
    const yi = +$('year').value;
    $('yearOut').textContent = data.years[yi];
    const s0 = shares(yi);
    const maps = $('maps');
    maps.replaceChildren();
    const box = document.createElement('div');
    box.className = 'mapbox main';
    const h = document.createElement('h3');
    h.textContent = `${data.years[yi]} · non-Swedish ${Math.round(nonSwedish(s0.pct))}%`;
    box.append(h, SwedenMap.renderMap(CATS, s0.pct, selectCat, selectedCat));
    maps.append(box);

    const s = shares(yi);
    const legend = $('legend');
    legend.replaceChildren();
    CATS.forEach((c, i) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-pressed', String(c.id === selectedCat));
      const sw = document.createElement('span');
      sw.className = 'sw';
      sw.style.background = c.color;
      const name = document.createElement('span');
      name.textContent = c.label;
      const pct = document.createElement('span');
      pct.className = 'pct';
      pct.textContent = `${s.pct[i].toFixed(1)}% · ${s.counts[i].toLocaleString('en')}`;
      b.append(sw, name, pct);
      b.addEventListener('click', () => selectCat(c.id));
      li.append(b);
      legend.append(li);
    });
    renderNames();
  }

  function renderNames() {
    const panel = $('names');
    if (!selectedCat) { panel.hidden = true; return; }
    panel.hidden = false;
    const yi = +$('year').value;
    const cat = CATS.find((c) => c.id === selectedCat);
    const q = $('search').value.trim().toLowerCase();
    const all = data.names
      .filter((n) => n.cat === selectedCat && n.counts[yi] > 0 && (!q || n.name.toLowerCase().includes(q)))
      .sort((a, b) => b.counts[yi] - a.counts[yi] || a.name.localeCompare(b.name, 'sv'));
    $('namesTitle').textContent = `${cat.label} – surnames in ${data.years[yi]}`;
    $('namesInfo').textContent = `${all.length.toLocaleString('en')} surnames` + (all.length > MAX_ROWS ? ` (showing the ${MAX_ROWS} most common – use search to narrow down)` : '');
    const body = $('namesBody');
    body.replaceChildren();
    for (const n of all.slice(0, MAX_ROWS)) {
      const tr = document.createElement('tr');
      const a = document.createElement('td');
      a.textContent = n.name;
      const b = document.createElement('td');
      b.className = 'num';
      b.textContent = n.counts[yi].toLocaleString('en');
      tr.append(a, b);
      body.append(tr);
    }
  }

  function selectCat(id) {
    selectedCat = selectedCat === id ? null : id;
    render();
    if (selectedCat) $('names').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // SCB files are often Windows-1252 or UTF-16; fall back when strict UTF-8 decoding fails.
  async function readText(file) {
    const buf = await file.arrayBuffer();
    const b = new Uint8Array(buf.slice(0, 2));
    if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(buf);
    if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(buf);
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(buf);
    } catch (e) {
      return new TextDecoder('windows-1252').decode(buf);
    }
  }

  async function load(file) {
    if (!file) return;
    setStatus(`Reading ${file.name}…`);
    try {
      await new Promise((r) => setTimeout(r)); // let the status paint before heavy work
      data = build(ParseCsv.parseCsv(await readText(file)));
    } catch (e) {
      setStatus(e.message || 'Could not read the file.', true);
      return;
    }
    const lost = [...data.names].filter((n) => /\uFFFD|ï¿½/.test(n.name)).length;
    const slider = $('year');
    slider.max = data.years.length - 1;
    slider.value = data.years.length - 1;
    selectedCat = null;
    $('upload').hidden = true;
    $('app').hidden = false;
    setStatus(lost ? `Warning: ${lost} surnames contain broken characters (the file itself has lost å/ä/ö; re-export it from SCB).` : '');
    render();
  }

  // Dataset-based origins are optional; without the file the old heuristics are used.
  fetch('surnames-lookup.json')
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => { if (j) setLookup(j); })
    .catch(() => {});

  $('file').addEventListener('change', (e) => load(e.target.files[0]));
  $('year').addEventListener('input', render);
  $('search').addEventListener('input', renderNames);
  $('reload').addEventListener('click', () => {
    $('file').value = '';
    $('app').hidden = true;
    $('upload').hidden = false;
  });
  const drop = $('drop');
  ['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', (e) => load(e.dataTransfer.files[0]));
})();
