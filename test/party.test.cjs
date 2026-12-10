const test = require('node:test');
const assert = require('node:assert/strict');
const Bar = require('../src/bar.js');
const Party = require('../src/party.js');

const drink = (name, method, ingredients) => ({ name, method, ingredients });
const negroni = drink('Negroni', 'Stir', [
  ['Gin', '1 oz', 'source'],
  ['Campari', '1 oz', 'source'],
  ['Sweet Vermouth', '1 oz', 'source'],
  ['Orange peel', '1 piece', 'source'],
]);
const americano = drink('Americano', 'Build', [
  ['Campari', '1 1/2 oz', 'source'],
  ['Sweet vermouth', '1 1/2 oz', 'source'],
  ['Soda water', 'Top', 'source'],
  ['Ice', '', 'source'],
]);
const daiquiri = drink('Daiquiri', 'Shake', [
  ['White rum', 2],
  ['Lime juice', 1],
  ['Simple syrup', 0.75],
]);

test('sanitize keeps a valid plan and drops malformed entries', () => {
  const plan = Party.sanitize({
    title: '  Friday   night ',
    guests: '12',
    perGuest: 50,
    items: [
      { id: 'a', servings: 4 },
      { id: 'a', servings: 2 },
      { id: 7 },
      null,
      { id: 'b', servings: -3 },
    ],
  });
  assert.deepEqual(plan, {
    title: 'Friday night',
    guests: 12,
    perGuest: 10,
    items: [
      { id: 'a', servings: 4 },
      { id: 'b', servings: 1 },
    ],
  });
  assert.deepEqual(Party.sanitize('nonsense'), Party.empty());
});

test('ranges count as their midpoint when adding up', () => {
  const Catalog = require('../src/catalog.js');
  assert.deepEqual(Catalog.parseMeasure(['Rum', '2-3 oz', 'source']), { ml: 75 });
  assert.deepEqual(Catalog.parseMeasure(['Mint', '2-4', 'source']), { count: 3, unit: 'pieces' });
  assert.equal(Catalog.measure(['Rum', '2-3 oz', 'source'], 'oz', 2), '2-3 oz (per serving)');
});

test('splitEvenly rounds up so everyone is covered', () => {
  const plan = {
    ...Party.empty(),
    guests: 7,
    perGuest: 2,
    items: [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
  };
  assert.deepEqual(
    Party.splitEvenly(plan).items.map((i) => i.servings),
    [5, 5, 5],
  );
});

test('shoppingList adds up amounts across drinks and checks the shelf', () => {
  const rows = Party.shoppingList(
    [
      { drink: negroni, servings: 4 },
      { drink: americano, servings: 2 },
    ],
    { inventory: ['gin', 'soda water'] },
  );
  const byKey = Object.fromEntries(rows.map((r) => [r.key, r]));
  assert.equal(byKey.campari.ml, 4 * 30 + 2 * 45);
  assert.deepEqual(byKey.campari.drinks, ['Negroni', 'Americano']);
  assert.equal(byKey.campari.have, false);
  assert.equal(byKey['sweet vermouth'].ml, 210, 'names are combined case-insensitively');
  assert.equal(byKey.campari.bottles, 0.3);
  assert.equal(byKey.gin.have, true);
  assert.equal(byKey['soda water'].asNeeded, true);
  assert.deepEqual(byKey['orange peel'].counts, { piece: 4 });
  assert.equal(byKey.ice, undefined, 'ice is assumed');
  assert.equal(rows[0].category, 'Spirits', 'sorted by shelf');
});

test('shoppingList respects your own counts-as rules', () => {
  const [row] = Party.shoppingList(
    [{ drink: drink('Rye sour', 'Shake', [['Rye whiskey', 2]]), servings: 1 }],
    {
      inventory: ['rittenhouse'],
      extra: { rittenhouse: ['rye whiskey'] },
    },
  );
  assert.equal(row.have, true);
});

test('batchPlan dilutes stirred and shaken drinks and leaves bubbles for the glass', () => {
  const stirred = Party.batchPlan(negroni, 10);
  assert.equal(stirred.style, 'stirred');
  assert.equal(stirred.liquid, 900);
  assert.equal(stirred.water, 180);
  assert.equal(stirred.perGlass, 90);
  const built = Party.batchPlan(americano, 4);
  assert.equal(built.style, 'built');
  assert.equal(built.water, 0);
  assert.deepEqual(
    built.topUps.map((t) => t.name),
    ['Soda water'],
  );
  assert.equal(Party.batchPlan(daiquiri, 2).water, Math.round(2 * 112.5 * 0.25));
});

test('shoppingAdvice ranks bottles by the drinks they unlock', () => {
  const recipe = (name, names) => ({ name, ingredients: names.map((n) => [n, '1 oz', 'source']) });
  const drinks = [
    recipe('Negroni', ['gin', 'campari', 'sweet vermouth']),
    recipe('Americano', ['campari', 'sweet vermouth', 'soda water']),
    recipe('Daiquiri', ['white rum', 'lime juice', 'simple syrup']),
    recipe('Rum Sour', ['rum', 'lime juice', 'simple syrup']),
  ];
  const { singles, pairs } = Bar.shoppingAdvice(drinks, [
    'gin',
    'lime juice',
    'simple syrup',
    'soda water',
  ]);
  assert.equal(singles[0].key, 'white rum');
  assert.deepEqual(
    singles[0].unlocks.map((d) => d.name),
    ['Daiquiri', 'Rum Sour'],
    'a specific bottle covers drinks that need its family',
  );
  assert.deepEqual(pairs[0].keys, ['campari', 'sweet vermouth']);
  assert.equal(pairs[0].unlocks.length, 2);
  assert.deepEqual(Bar.shoppingAdvice(drinks, []).singles, []);
});

test('shoppingList marks ingredients covered by a close swap', () => {
  const rows = Party.shoppingList([{ drink: daiquiri, servings: 2 }], {
    inventory: ['silver rum', 'lime', 'sugar'],
    swaps: true,
  });
  const byKey = Object.fromEntries(rows.map((r) => [r.key, r]));
  assert.equal(byKey['white rum'].swap, null, 'silver rum is an alias of white rum');
  assert.equal(byKey['white rum'].have, true);
  assert.equal(byKey['lime juice'].swap, 'lime');
  assert.equal(byKey['simple syrup'].swap, 'sugar');
  const strict = Party.shoppingList([{ drink: daiquiri, servings: 2 }], {
    inventory: ['silver rum', 'lime'],
  });
  assert.equal(strict.find((r) => r.key === 'lime juice').have, false);
});
