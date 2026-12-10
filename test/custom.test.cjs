const { test } = require('node:test');
const assert = require('node:assert/strict');
const Custom = require('../src/custom.js');
const Bar = require('../src/bar.js');

const drink = {
  id: 'custom-1234',
  name: '  House   Sour ',
  description: 'Our weeknight sour.',
  ingredients: [
    ['Rittenhouse', '2 oz'],
    ['Lemon juice', '0.75 oz'],
    ['Simple syrup', '0.75 oz'],
  ],
  steps: 'Shake with ice. Strain.',
  glass: 'Coupe',
  method: 'Shake',
  basedOn: 'whiskey-sour',
  createdAt: '2026-12-10T10:00:00Z',
};

test('custom drinks validate and render like catalog drinks', () => {
  const stored = Custom.validateDrink(drink);
  assert.equal(stored.name, 'House Sour');
  assert.equal(stored.basedOn, 'whiskey-sour');
  const d = Custom.toDrink(stored);
  assert.equal(d.custom, true);
  assert.equal(d.shape, 'coupe');
  assert.equal(d.description, 'Our weeknight sour.');
  assert.deepEqual(d.ingredients[0], ['Rittenhouse', '2 oz', 'source']);
  d.ingredients[0][0] = 'Changed';
  assert.equal(stored.ingredients[0][0], 'Rittenhouse', 'rendering never mutates the stored drink');
});

test('custom drinks need a name, an id, ingredients and steps', () => {
  assert.throws(() => Custom.validateDrink({ ...drink, name: ' ' }), /name/);
  assert.throws(() => Custom.validateDrink({ ...drink, id: 'tcdb-1' }), /ID/);
  assert.throws(() => Custom.validateDrink({ ...drink, ingredients: [] }), /ingredients/);
  assert.throws(() => Custom.validateDrink({ ...drink, steps: '' }), /instructions/);
  assert.equal(Custom.validateDrink({ ...drink, basedOn: 'custom-1234' }).basedOn, null);
});

test('stored custom drinks drop invalid and duplicate entries', () => {
  const list = Custom.sanitizeDrinks([drink, { ...drink, name: 'Dupe' }, { id: 'x' }, null, 7]);
  assert.equal(list.length, 1);
  assert.deepEqual(Custom.sanitizeDrinks('nope'), []);
});

test('custom bar items get a key, a category and an optional counts-as rule', () => {
  const item = Custom.validateIngredient({ name: ' Rittenhouse ', countsAs: 'Rye Whiskey' });
  assert.deepEqual(item, {
    key: 'rittenhouse',
    name: 'Rittenhouse',
    category: 'Spirits',
    countsAs: 'rye whiskey',
  });
  assert.equal(
    Custom.validateIngredient({ name: 'Yuzu juice', category: 'Bogus' }).category,
    'Mixers & juices',
  );
  assert.equal(Custom.validateIngredient({ name: 'Foo', countsAs: 'foo' }).countsAs, null);
  assert.throws(() => Custom.validateIngredient({ name: '' }), /name/);
  assert.throws(() => Custom.validateIngredient({ name: 'Ice' }), /always included/);
});

test('counts-as rules let custom items satisfy recipes, including spirit families', () => {
  const items = Custom.sanitizeIngredients([
    { name: 'Rittenhouse', countsAs: 'rye whiskey' },
    { name: 'rittenhouse', countsAs: 'bourbon' },
  ]);
  assert.equal(items.length, 1, 'duplicates by name are dropped');
  const rules = Custom.rulesFor(items);
  const sour = { ingredients: [['Whiskey'], ['Lemon juice']] };
  const shelf = new Set(['rittenhouse', 'lemon juice']);
  assert.equal(Bar.availability(sour, shelf, true, rules).ready, true);
  assert.equal(Bar.availability(sour, shelf).ready, false, 'without the rule it does not match');
  assert.equal(Bar.matches('rittenhouse', 'bourbon', rules), false);
  const own = Custom.validateDrink({ ...drink, ingredients: [['Rittenhouse', '2 oz']] });
  assert.deepEqual(Custom.toDrink(own).bases, ['Other']);
  assert.deepEqual(
    Custom.toDrink(own, rules).bases,
    ['Whiskey'],
    'counts-as drives spirit filters',
  );
});

test('bar categories group common ingredients sensibly', () => {
  assert.equal(Bar.category('Sloe gin'), 'Liqueurs & wine');
  assert.equal(Bar.category('Gin'), 'Spirits');
  assert.equal(Bar.category('Ginger beer'), 'Mixers & juices');
  assert.equal(Bar.category('Orange bitters'), 'Bitters');
  assert.equal(Bar.category('Coffee liqueur'), 'Liqueurs & wine');
  assert.equal(Bar.category('Orange peel'), 'Fresh & garnish');
  assert.equal(Bar.category('Lime juice'), 'Mixers & juices');
});
