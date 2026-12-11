const { test } = require('node:test');
const assert = require('node:assert/strict');
const Backup = require('../src/backup.js');

class MemoryStorage {
  constructor(entries = {}) {
    this.map = new Map(Object.entries(entries));
    this.failOn = null;
  }
  getItem(key) {
    return this.map.has(key) ? this.map.get(key) : null;
  }
  setItem(key, value) {
    if (key === this.failOn) throw Error('QuotaExceededError');
    this.map.set(key, String(value));
  }
  removeItem(key) {
    this.map.delete(key);
  }
}

const version = {
  id: 'version-1',
  title: 'A softer pour',
  ingredients: [['Gin', '1.5 oz', 'source']],
  steps: 'Stir over ice.',
  glass: 'Rocks',
  method: 'Stir',
};
const filled = () =>
  new MemoryStorage({
    'drinker-saved': JSON.stringify(['negroni', 'tcdb-11007']),
    'drinker-bar': JSON.stringify(['gin', 'campari']),
    'drinker-units': JSON.stringify('ml'),
    'drinker-ignore-garnishes': JSON.stringify(false),
    'drinker-neon': JSON.stringify(false),
    'drinker-notebook-v1': JSON.stringify({
      negroni: { notes: 'Less sweet.', preferred: 'version-1', versions: [version] },
    }),
    'drinker-catalog-v1': JSON.stringify({ drinks: [] }),
    'drinker-custom-drinks-v1': JSON.stringify([
      {
        id: 'custom-abc',
        name: 'House Sour',
        description: '',
        ingredients: [['Rittenhouse', '2 oz', 'source']],
        steps: 'Shake.',
        glass: 'Coupe',
        method: 'Shake',
        basedOn: 'whiskey-sour',
        createdAt: '2026-12-10T00:00:00.000Z',
      },
    ]),
    'drinker-custom-ingredients-v1': JSON.stringify([
      { key: 'rittenhouse', name: 'Rittenhouse', category: 'Spirits', countsAs: 'rye whiskey' },
    ]),
    'drinker-party-v1': JSON.stringify({
      title: 'Friday night',
      guests: 6,
      perGuest: 2,
      items: [{ id: 'negroni', servings: 6 }],
    }),
    'drinker-log-v1': JSON.stringify([
      {
        id: 'log-1',
        drinkId: 'negroni',
        name: 'Negroni',
        version: '',
        date: '2026-12-01T12:00:00.000Z',
        rating: 5,
        note: 'Perfect.',
      },
    ]),
    'drinker-bottles-v1': JSON.stringify({
      campari: { level: 25, opened: '2026-11-01', size: 750, price: 28.5 },
    }),
    'drinker-currency': JSON.stringify('EUR'),
    'drinker-allow-swaps': JSON.stringify(false),
    'drinker-theme': JSON.stringify('latte'),
  });

test('a backup round-trips every kind of user data', () => {
  const source = filled();
  const backup = Backup.collect(source, new Date('2026-12-10T12:00:00Z'));
  assert.equal(backup.format, 'the-drinker-backup');
  assert.equal(backup.exportedAt, '2026-12-10T12:00:00.000Z');
  const parsed = Backup.parse(JSON.stringify(backup));
  assert.equal(parsed.source, 'backup');
  const target = new MemoryStorage();
  Backup.apply(target, parsed.data);
  for (const key of Object.values(Backup.keys))
    assert.deepEqual(JSON.parse(target.getItem(key)), JSON.parse(source.getItem(key)), key);
  assert.deepEqual(Backup.summarize(parsed.data), {
    saved: 2,
    bar: 2,
    notes: 1,
    versions: 1,
    customDrinks: 1,
    customIngredients: 1,
    party: 1,
    log: 1,
    bottles: 1,
  });
});

test('backups contain only user data, never the API key or recipe cache', () => {
  const text = JSON.stringify(Backup.collect(filled()));
  assert.ok(!text.includes('drinker-catalog-v1'));
  assert.ok(!/api.?key/i.test(text));
  assert.deepEqual(Object.keys(JSON.parse(text).data).sort(), [
    'allowSwaps',
    'bar',
    'bottles',
    'currency',
    'customDrinks',
    'customIngredients',
    'ignoreGarnishes',
    'log',
    'neon',
    'notebook',
    'party',
    'saved',
    'theme',
    'units',
  ]);
});

test('a raw localStorage copy from the browser version can be restored', () => {
  const dump = Object.fromEntries(filled().map);
  const parsed = Backup.parse(JSON.stringify(dump));
  assert.equal(parsed.source, 'browser');
  assert.equal(parsed.data.units, 'ml');
  assert.deepEqual(parsed.data.saved, ['negroni', 'tcdb-11007']);
  assert.equal(parsed.data.notebook.negroni.versions[0].title, 'A softer pour');
});

test('restores replace current data, including resetting the neon preference', () => {
  const target = filled();
  Backup.apply(target, { saved: ['martini'], bar: [], notebook: {} });
  assert.deepEqual(JSON.parse(target.getItem('drinker-saved')), ['martini']);
  assert.deepEqual(JSON.parse(target.getItem('drinker-bar')), []);
  assert.equal(JSON.parse(target.getItem('drinker-units')), 'oz');
  assert.equal(target.getItem('drinker-neon'), null);
  assert.deepEqual(JSON.parse(target.getItem('drinker-notebook-v1')), {});
});

test('malformed and hostile values are dropped, not stored', () => {
  // Raw JSON, so "__proto__" arrives as a real key the way it would in a crafted file.
  const { data } = Backup.parse(
    '{"format":"the-drinker-backup","version":1,"data":{' +
      '"saved":["ok-id","<script>",42,"ok-id","' +
      'x'.repeat(200) +
      '"],' +
      '"bar":["  Light Rum ",null,""],"units":"gallons",' +
      '"notebook":{"__proto__":{"notes":"x"},"bad id!":{"notes":"x"},"good":{"notes":7}}}}',
  );
  assert.deepEqual(data.saved, ['ok-id']);
  assert.deepEqual(data.bar, ['white rum']);
  assert.equal(data.units, 'oz');
  assert.deepEqual(Object.keys(data.notebook), ['good']);
  assert.equal(data.notebook.good.notes, '');
  assert.equal({}.notes, undefined, 'no prototype pollution');
});

test('unrelated files and newer backup versions are rejected with clear messages', () => {
  assert.throws(() => Backup.parse('not json'), /not valid JSON/);
  assert.throws(() => Backup.parse('[]'), /not a The Drinker backup/);
  assert.throws(() => Backup.parse('{"name":"package"}'), /not a The Drinker backup/);
  assert.throws(
    () => Backup.parse(JSON.stringify({ format: 'the-drinker-backup', version: 5, data: {} })),
    /newer version/,
  );
});

test('a failed write leaves the previous data in place', () => {
  const target = filled();
  const before = new Map(target.map);
  target.failOn = 'drinker-notebook-v1';
  assert.throws(() => Backup.apply(target, { saved: [], bar: [], notebook: {} }), /full/);
  target.failOn = null;
  for (const key of Object.values(Backup.keys)) assert.equal(target.getItem(key), before.get(key));
});

test('an empty backup is recognized so it is not restored by mistake', () => {
  assert.equal(
    Backup.isEmpty(Backup.parse(JSON.stringify(Backup.collect(new MemoryStorage()))).data),
    true,
  );
  assert.equal(Backup.isEmpty(Backup.collect(filled()).data), false);
});

test('version 1 backups, made before custom drinks existed, still restore', () => {
  const v1 = {
    format: 'the-drinker-backup',
    version: 1,
    exportedAt: '2026-12-09T00:00:00Z',
    data: { saved: ['negroni'], bar: ['gin'], notebook: {} },
  };
  const { data } = Backup.parse(JSON.stringify(v1));
  assert.deepEqual(data.saved, ['negroni']);
  assert.deepEqual(data.customDrinks, []);
  assert.deepEqual(data.customIngredients, []);
});

test('a 0.9.0 backup with the light theme under its old name restores as Latte', () => {
  const { data } = Backup.parse(
    JSON.stringify({ format: 'the-drinker-backup', version: 4, data: { theme: 'speakeasy' } }),
  );
  assert.equal(data.theme, 'latte');
  assert.equal(Backup.normalize({ theme: 'something else' }).theme, 'neon');
});
