const test = require('node:test');
const assert = require('node:assert/strict');
const Bar = require('../src/bar.js');
const Bottles = require('../src/bottles.js');

test('sanitize keeps valid details and drops the rest', () => {
  const clean = Bottles.sanitize({
    Campari: { level: 25, opened: '2026-11-01', size: 750, price: 28.5 },
    'Sweet vermouth': { level: 'lots', opened: 'yesterday', size: -1, price: null },
    gin: { level: 140, price: 30 },
    __proto__: { level: 50 },
  });
  assert.deepEqual(clean, {
    campari: { level: 25, opened: '2026-11-01', size: 750, price: 28.5 },
    gin: { level: null, opened: null, size: null, price: 30 },
  });
});

test('status flags low bottles and perishables opened too long ago', () => {
  const now = Date.parse('2026-12-10T12:00:00');
  const vermouth = Bottles.status('sweet vermouth', { level: 50, opened: '2026-10-20' }, now);
  assert.equal(vermouth.stale, true);
  assert.equal(vermouth.opened, 51);
  assert.match(vermouth.tip, /month/);
  assert.equal(Bottles.status('gin', { level: 10, opened: '2020-01-01' }, now).stale, false);
  assert.equal(Bottles.status('gin', { level: 10 }, now).low, true);
  assert.equal(Bottles.shelfLife('baileys irish cream').days, 180);
});

test('drinkCost prices each serving from the bottle that covers the ingredient', () => {
  const negroni = {
    ingredients: [
      ['Gin', '1 oz', 'source'],
      ['Campari', '1 oz', 'source'],
      ['Sweet vermouth', '1 oz', 'source'],
      ['Orange peel', '1 piece', 'source'],
    ],
  };
  const shelf = ['london dry gin', 'campari', 'sweet vermouth', 'orange peel'];
  const cost = Bottles.drinkCost(negroni, Bar.availability(negroni, shelf, false), {
    'london dry gin': { size: 750, price: 25 },
    campari: { size: 1000, price: 40 },
  });
  assert.equal(cost.measured, 3);
  assert.equal(cost.priced, 2);
  assert.equal(Math.round(cost.cost * 100), 220);
});
