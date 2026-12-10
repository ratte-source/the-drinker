const test = require('node:test');
const assert = require('node:assert/strict');
const Journal = require('../src/journal.js');

const entry = (id, drinkId, rating, date = '2026-12-01T12:00:00Z') => ({
  id,
  drinkId,
  name: drinkId,
  date,
  rating,
});

test('sanitize keeps valid entries newest first and drops bad ones', () => {
  const log = Journal.sanitize([
    entry('a', 'negroni', 5, '2026-11-01T12:00:00Z'),
    entry('b', 'negroni', 9),
    entry('a', 'dup', 3),
    { id: 'c', drinkId: 'x', date: 'not a date' },
    null,
    { ...entry('d', 'daiquiri', null), note: '  less   sugar ' },
  ]);
  assert.deepEqual(
    log.map((e) => [e.id, e.rating]),
    [
      ['b', null],
      ['d', null],
      ['a', 5],
    ],
  );
  assert.equal(log[1].note, 'less sugar');
});

test('stats count makes and average ratings', () => {
  const s = Journal.stats([
    entry('a', 'negroni', 5),
    entry('b', 'negroni', 4),
    entry('c', 'negroni', null),
  ]);
  assert.deepEqual(s.get('negroni'), { count: 3, last: '2026-12-01T12:00:00Z', rating: 4.5 });
});

test('suggestions favour what you rated highly and skip what you made', () => {
  const d = (id, name, base, method, ingredients) => ({
    id,
    name,
    base,
    bases: [base],
    method,
    description: '',
    ingredients: ingredients.map((n) => [n, '1 oz', 'source']),
  });
  const drinks = [
    d('negroni', 'Negroni', 'Gin', 'Stir', ['gin', 'campari', 'sweet vermouth']),
    d('boulevardier', 'Boulevardier', 'Whiskey', 'Stir', ['bourbon', 'campari', 'sweet vermouth']),
    d('pina', 'Pina Colada', 'Rum', 'Shake', ['white rum', 'coconut cream', 'pineapple juice']),
    d('mojito', 'Mojito', 'Rum', 'Build', ['white rum', 'lime', 'mint', 'soda water']),
  ];
  const log = [entry('a', 'negroni', 5), entry('b', 'pina', 1)];
  const picks = Journal.suggestions(drinks, log);
  assert.deepEqual(
    picks.map((p) => p.drink.id),
    ['boulevardier'],
  );
  assert.equal(picks[0].because.id, 'negroni');
  assert.deepEqual(Journal.suggestions(drinks, []), []);
});
