// Builds surnames-lookup.json (surname -> origin category) from the global
// surnames dataset. Usage: node build-lookup.js [surnames.csv] [country_codes.csv] [minTotal]
const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline');

const DEFAULT_DIR = path.join(__dirname, 'data', 'surnames');
const surnamesFile = process.argv[2] || path.join(DEFAULT_DIR, 'surnames.csv');
const countriesFile = process.argv[3] || path.join(DEFAULT_DIR, 'country_codes.csv');
const MIN_TOTAL = Number(process.argv[4] || 500);

const REGIONS = {
  sv: 'SE',
  nordic: 'FI NO DK IS',
  east: 'AL BG BY CZ EE GE HR HU LT MD PL RS RU SI',
  mena: 'AE AZ BH DJ_ DZ EG IL IQ IR JO KW LB LY MA OM PS QA SA SD SY TN TR YE',
  asia: 'AF BD BN CN FJ HK ID IN JP KH KR KZ MO MV MY PH SG TM TW',
  africa: 'AO BF BI BW CM DJ ET GH MU NA NG ZA',
  west: 'AR AT BE BO BR CA CH CL CO CR CY DE EC ES FR GB GR GT HN HT IE IT JM LU MT MX NL PA PE PR PT SV US UY',
};
const countryCat = {};
for (const [cat, codes] of Object.entries(REGIONS)) {
  for (const c of codes.split(/\s+/)) if (!c.endsWith('_')) countryCat[c] = cat;
}

async function main() {
  const known = new Set(
    fs.readFileSync(countriesFile, 'utf8').split(/\r?\n/).slice(1).map((l) => l.split(',')[0]).filter(Boolean)
  );
  const unmapped = [...known].filter((c) => !countryCat[c]);
  if (unmapped.length) console.warn('Countries without category:', unmapped.join(' '));

  const catIds = Object.keys(REGIONS);
  const agg = new Map(); // name -> Float64Array per category
  const rl = readline.createInterface({ input: fs.createReadStream(surnamesFile), crlfDelay: Infinity });
  let first = true;
  for await (const line of rl) {
    if (first) { first = false; continue; }
    const i2 = line.lastIndexOf(',');
    const i3 = line.lastIndexOf(',', i2 - 1);
    const i4 = line.lastIndexOf(',', i3 - 1);
    if (i4 < 1) continue;
    const cat = countryCat[line.slice(i3 + 1, i2)];
    const count = Number(line.slice(i2 + 1));
    if (!cat || !(count > 0)) continue;
    const name = line.slice(0, i4).replace(/^"|"$/g, '').toLowerCase().normalize('NFC').trim();
    if (!name) continue;
    let arr = agg.get(name);
    if (!arr) { arr = new Float64Array(catIds.length); agg.set(name, arr); }
    arr[catIds.indexOf(cat)] += count;
  }

  const out = Object.fromEntries(catIds.map((c) => [c, []]));
  let kept = 0;
  for (const [name, arr] of agg) {
    let total = 0, best = 0;
    arr.forEach((v, i) => { total += v; if (v > arr[best]) best = i; });
    if (total < MIN_TOTAL) continue;
    out[catIds[best]].push(name);
    kept++;
  }
  const dest = path.join(__dirname, 'surnames-lookup.json');
  fs.writeFileSync(dest, JSON.stringify(Object.fromEntries(Object.entries(out).map(([c, n]) => [c, n.join('\n')]))));
  console.log(`Wrote ${kept} of ${agg.size} surnames to ${dest}`);
}

main();
