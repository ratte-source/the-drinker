const { test } = require('node:test');
const assert = require('node:assert/strict');
const Bar = require('../src/bar.js');
test('aliases collapse case, spacing and equivalent ingredient names', () => {
  assert.equal(Bar.canonical('  Sugar   Syrup '), 'simple syrup');
  assert.equal(Bar.canonical('Light Rum'), 'white rum');
  assert.equal(Bar.canonical('Fresh lime juice'), 'lime juice');
  assert.ok(Bar.matches('club soda', 'Carbonated water'));
});
test('specific spirits satisfy a family but not the reverse or distinct ingredients', () => {
  assert.ok(Bar.matches('Bourbon', 'Whiskey'));
  assert.ok(Bar.matches('white rum', 'rum'));
  assert.equal(Bar.matches('rum', 'white rum'), false);
  assert.equal(Bar.matches('whiskey', 'bourbon'), false);
  assert.equal(Bar.matches('dark rum', 'white rum'), false);
  assert.equal(Bar.matches('gin', 'sloe gin'), false);
  assert.equal(Bar.matches('ginger ale', 'ginger beer'), false);
  assert.equal(Bar.matches('lime', 'lime juice'), false);
  assert.equal(Bar.matches('sweet vermouth', 'dry vermouth'), false);
});
test('availability counts unique missing ingredients and assumes ice and water', () => {
  const d = {
    ingredients: [
      ['Light rum'],
      ['Lime juice'],
      ['Sugar syrup'],
      ['Ice cubes'],
      ['Water'],
      ['Lime juice'],
    ],
  };
  const a = Bar.availability(d, new Set(['white rum', 'simple syrup']));
  assert.deepEqual(a.missing, ['Lime juice']);
  assert.equal(a.ready, false);
  assert.equal(
    Bar.availability(d, new Set(['white rum', 'simple syrup', 'lime juice'])).ready,
    true,
  );
});
test('garnish policy is reversible and does not skip fruit or juice without explicit metadata', () => {
  const d = {
    ingredients: [['Gin'], ['Lemon juice'], ['Lemon peel'], ['Olive', '1, for garnish', 'source']],
  };
  const inv = new Set(['gin', 'lemon juice']);
  assert.equal(Bar.availability(d, inv, true).ready, true);
  assert.deepEqual(Bar.availability(d, inv, false).missing, ['Lemon peel', 'Olive']);
  assert.equal(Bar.optional(['Lime juice']), false);
  assert.equal(Bar.optional(['Lime']), false);
  assert.equal(Bar.optional(['Mint']), false);
});
test('mixing checklist splits sentences without splitting decimal amounts', () => {
  assert.deepEqual(Bar.steps('Add 1.5 oz gin. Stir with ice.\nStrain and serve.'), [
    'Add 1.5 oz gin.',
    'Stir with ice.',
    'Strain and serve.',
  ]);
});

test('close swaps count only when allowed, and only in the right direction', () => {
  const Bar = require('../src/bar.js');
  const margarita = {
    ingredients: [
      ['Tequila', '2 oz', 'source'],
      ['Triple sec', '1 oz', 'source'],
      ['Lime juice', '1 oz', 'source'],
      ['Lime wedge', 'Garnish', 'source'],
    ],
  };
  const shelf = ['blanco tequila', 'grand marnier', 'lime'];
  assert.equal(Bar.availability(margarita, shelf).ready, false);
  const swapped = Bar.availability(margarita, shelf, true, {}, true);
  assert.equal(swapped.ready, true);
  assert.deepEqual(
    swapped.swapped.map((s) => [s.ingredient, s.using]),
    [
      ['Triple sec', 'grand marnier'],
      ['Lime juice', 'lime'],
    ],
  );
  assert.deepEqual(Bar.swapsFor('lime'), [], 'lime juice is no stand-in for a lime');
  const { singles } = Bar.shoppingAdvice([margarita], ['tequila', 'lime'], { swaps: true });
  assert.equal(singles[0].key, 'triple sec');
});
