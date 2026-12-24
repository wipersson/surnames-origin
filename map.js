// Single Sweden map (outline in sweden-path.js) filled with stacked origin bands.
(function (root) {
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, text) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    return e;
  };

  const D = root.SWEDEN_PATH;
  let box = null;
  function bbox() {
    if (box) return box;
    const svg = el('svg', { width: 0, height: 0, style: 'position:absolute;visibility:hidden' });
    svg.appendChild(el('path', { d: D }));
    document.body.appendChild(svg);
    const b = svg.firstChild.getBBox();
    svg.remove();
    box = { x: b.x, y: b.y, w: b.width, h: b.height };
    return box;
  }

  // Horizontal middle of the longest filled run on row y, so labels land on land.
  let ctx = null, path2d = null;
  function midX(y) {
    const b = bbox();
    ctx = ctx || document.createElement('canvas').getContext('2d');
    path2d = path2d || new Path2D(D);
    let best = null, start = null;
    for (let x = b.x; x <= b.x + b.w; x += 2) {
      const inside = ctx.isPointInPath(path2d, x, y);
      if (inside && start === null) start = x;
      if ((!inside || x + 2 > b.x + b.w) && start !== null) {
        if (!best || x - start > best[1] - best[0]) best = [start, x];
        start = null;
      }
    }
    return best ? (best[0] + best[1]) / 2 : b.x + b.w / 2;
  }

  const LIGHT_TEXT = new Set(['mena', 'africa', 'east', 'west']);
  let uid = 0;

  // shares: percent per category, same order as cats; bands stack from south (first) to north.
  function renderMap(cats, shares, onSelect, selectedId) {
    const b = bbox();
    const id = 'sweclip' + uid++;
    const svg = el('svg', { viewBox: `${b.x} ${b.y} ${b.w} ${b.h}`, class: 'map', role: 'img', 'aria-label': 'Map of Sweden by surname origin' });
    const clip = el('clipPath', { id });
    clip.appendChild(el('path', { d: D }));
    svg.appendChild(el('defs', {})).appendChild(clip);

    const total = shares.reduce((a, c) => a + c, 0) || 1;
    const g = el('g', { 'clip-path': `url(#${id})` });
    const labels = [];
    let y = b.y + b.h;
    cats.forEach((c, i) => {
      const h = (shares[i] / total) * b.h;
      if (h <= 0) return;
      y -= h;
      const r = el('rect', { x: b.x, y: y.toFixed(2), width: b.w, height: h.toFixed(2), fill: c.color, class: 'band' + (c.id === selectedId ? ' sel' : '') });
      r.addEventListener('click', () => onSelect(c.id));
      r.appendChild(el('title', {}, `${c.label}: ${((shares[i] / total) * 100).toFixed(1)}%`));
      g.appendChild(r);
      if (h >= 14) labels.push([c, y + h / 2, shares[i] / total]);
    });
    svg.appendChild(g);
    svg.appendChild(el('path', { d: D, fill: 'none', stroke: '#333', 'stroke-width': 0.8, 'pointer-events': 'none' }));
    for (const [c, cy, share] of labels) {
      svg.appendChild(el('text', {
        x: midX(cy).toFixed(1), y: (cy + 6).toFixed(1), 'text-anchor': 'middle', class: 'lbl',
        fill: LIGHT_TEXT.has(c.id) ? '#fff' : '#111', 'pointer-events': 'none',
      }, `${Math.round(share * 100)}%`));
    }
    return svg;
  }

  root.SwedenMap = { renderMap };
})(window);
