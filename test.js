const test = require('node:test');
const assert = require('node:assert');
const { classify, setLookup } = require('./classify.js');
const { parseCsv } = require('./parse.js');

test('classifies representative names', () => {
  const cases = {
    Andersson: 'sv', Lindberg: 'sv', 'von Essen': 'sv',
    Virtanen: 'nordic', Hansen: 'nordic',
    Kowalski: 'east', Petrović: 'east',
    Schmidt: 'west', Rossi: 'west', 'van der Berg': 'west',
    Mohamed: 'mena', 'Al Hassan': 'mena', Yilmaz: 'mena',
    Nguyen: 'asia', Singh: 'asia',
    Warsame: 'africa', Gebremedhin: 'africa',
    Xqz: 'unc',
  };
  for (const [name, cat] of Object.entries(cases)) assert.strictEqual(classify(name), cat, name);
});

test('parses SCB long format with missing values', () => {
  const csv = '\uFEFF"last names","year","Last names"\n"A Anthony","2010",..\n"A Anthony","2011",11\n"B, Test","2011","1 200"\n';
  const { years, rows } = parseCsv(csv);
  assert.deepStrictEqual(years, [2011]);
  assert.strictEqual(rows.get('A Anthony').get(2011), 11);
  assert.strictEqual(rows.get('B, Test').get(2011), 1200);
});

test('parses wide format and rejects junk', () => {
  const { years, rows } = parseCsv('name;2000;2001\nBerg;15;..\n');
  assert.deepStrictEqual(years, [2000]);
  assert.strictEqual(rows.get('Berg').get(2000), 15);
  assert.throws(() => parseCsv('a,b\nx,y\n'));
});

test('parseCsv handles tab delimiter and thousands separators', () => {
  const { parseCsv } = require('./parse.js');
  const r = parseCsv('name\t2019\t2020\nLindström\t24,149\t25,000\nWallin\t12,870\t..');
  assert.equal(r.rows.get('Lindström').get(2019), 24149);
  assert.equal(r.rows.get('Wallin').get(2020), undefined);
});

test('dataset lookup takes precedence, heuristics are the fallback', () => {
  setLookup({ asia: 'andersson\nxqz' });
  assert.strictEqual(classify('Andersson'), 'asia');
  assert.strictEqual(classify('Xqz'), 'asia');
  assert.strictEqual(classify('Lindberg'), 'sv');
  setLookup({});
});
