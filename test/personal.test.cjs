const { test } = require('node:test');
const assert = require('node:assert/strict');
const P = require('../src/personal.js');
const Bar = require('../src/bar.js');
const { measure } = require('../src/catalog.js');
const original = {
  id: 'negroni',
  name: 'Negroni',
  ingredients: [
    ['Gin', 1],
    ['Campari', 1],
  ],
  steps: 'Stir.',
  glass: 'Rocks',
  method: 'Stir',
};
const version = {
  id: 'version-1',
  title: 'A softer pour',
  ingredients: [
    ['Gin', '1.5 oz'],
    ['Campari', '0.5 oz'],
  ],
  steps: 'Stir over ice.',
  glass: 'Rocks',
  method: 'Stir',
};
test('saving and resolving a preferred version leaves the source intact', () => {
  const before = JSON.stringify(original);
  const e = P.saveVersion(P.empty(), version, true);
  const d = P.resolve(original, e);
  assert.equal(d.personalVersion, 'A softer pour');
  assert.equal(measure(d.ingredients[0], 'ml', 2), '90 ml');
  assert.equal(JSON.stringify(original), before);
  assert.equal(P.resolve(original, e, null), original);
  d.ingredients[0][0] = 'Changed';
  assert.equal(e.versions[0].ingredients[0][0], 'Gin');
});
test('editing a version replaces its identity and preserves notes', () => {
  let e = { ...P.empty(), notes: 'Less sweet.' };
  e = P.saveVersion(e, version, true);
  e = P.saveVersion(e, { ...version, title: 'Revised' }, true);
  assert.equal(e.versions.length, 1);
  assert.equal(e.notes, 'Less sweet.');
  assert.equal(e.versions[0].title, 'Revised');
  e = P.saveVersion(e, version, false);
  assert.equal(e.preferred, null);
});
test('invalid versions cannot be saved', () => {
  for (const input of [
    { ...version, title: ' ' },
    { ...version, steps: '' },
    { ...version, ingredients: [] },
    { ...version, ingredients: [['', '1 oz']] },
  ])
    assert.throws(() => P.validateVersion(input));
});
test('stored notebook survives round trip and ignores malformed records and stale preferences', () => {
  const input = {
    negroni: {
      notes: 'Hello <script>',
      preferred: 'missing',
      versions: [version, { title: 'broken' }, version],
    },
    bad: [],
    other: null,
  };
  const data = P.sanitize(JSON.parse(JSON.stringify(input)));
  assert.equal(data.negroni.notes, 'Hello <script>');
  assert.equal(data.negroni.versions.length, 1);
  assert.equal(data.negroni.preferred, null);
  assert.equal(P.sanitize([]).negroni, undefined);
});
test('deleting the preferred version falls back to original without deleting notes or other versions', () => {
  let e = P.saveVersion({ ...P.empty(), notes: 'My note' }, version, true);
  e = P.saveVersion(e, { ...version, id: 'version-2' }, false);
  e = P.removeVersion(e, 'version-1');
  assert.equal(e.notes, 'My note');
  assert.equal(e.preferred, null);
  assert.equal(e.versions.length, 1);
  assert.equal(P.resolve(original, e), original);
});
test('preferred ingredients drive pantry matching and spirit classification', () => {
  const e = P.saveVersion(P.empty(), { ...version, ingredients: [['Vodka', '2 oz']] }, true);
  const d = P.resolve(original, e);
  assert.equal(Bar.availability(d, new Set(['vodka'])).ready, true);
  assert.equal(Bar.availability(original, new Set(['vodka'])).ready, false);
  assert.deepEqual(d.bases, ['Vodka']);
  assert.equal(d.description, 'Vodka');
});
