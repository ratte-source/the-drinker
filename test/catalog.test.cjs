const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { normalize, measure, classifyIngredients } = require('../src/catalog.js');
const { createCatalogService, verifyKey, queries } = require('../electron/catalog-service.cjs');
const { createKeyStore } = require('../electron/key-store.cjs');
const record = {
  idDrink: '123',
  strDrink: 'Example',
  strInstructions: 'Shake with ice.',
  strGlass: 'Cocktail glass',
  strIngredient1: 'Gin',
  strMeasure1: '1 1/2 oz',
  strIngredient3: 'Campari',
  strMeasure3: '1/2 oz',
  strDrinkThumb: 'https://www.thecocktaildb.com/images/media/drink/example.jpg',
};
test('normalizes sparse ingredient slots, mixed bases, and glassware', () => {
  const d = normalize(record);
  assert.equal(d.ingredients.length, 2);
  assert.deepEqual(d.bases, ['Gin', 'Aperitif']);
  assert.equal(d.shape, 'coupe');
  assert.equal(d.id, 'tcdb-123');
  assert.equal(d.method, 'Shake');
  assert.ok(d.image);
});
test('rejects incomplete records and untrusted image origins', () => {
  assert.equal(normalize({ ...record, strInstructions: '' }), null);
  assert.equal(normalize({ ...record, strDrinkThumb: 'https://evil.test/photo.jpg' }).image, '');
});
test('converts supported quantities while retaining descriptive source measures', () => {
  assert.equal(measure(['Gin', '1 1/2 oz', 'source'], 'ml'), '45 ml');
  assert.equal(measure(['Gin', '1/2 oz', 'source'], 'ml'), '15 ml');
  assert.equal(measure(['Gin', '3 cl', 'source'], 'oz'), '1 oz');
  assert.equal(measure(['Bitters', '2 dashes', 'source'], 'ml'), '2 dashes');
  assert.equal(measure(['Mint', '', 'source'], 'ml'), 'To taste / as directed');
});
test('scales before rounding and preserves ambiguous per-serving measures', () => {
  assert.equal(measure(['Gin', '1 cl', 'source'], 'oz', 2), '0.67 oz');
  assert.equal(measure(['Gin', '1 1/2 oz', 'source'], 'ml', 2), '90 ml');
  assert.equal(measure(['Bitters', '2 dashes', 'source'], 'ml', 3), '6 dashes');
  assert.equal(measure(['Soda', 'Top up', 'source'], 'ml', 2), 'Top up (per serving)');
  assert.equal(measure(['Gin', 2], 'ml', 2), '120 ml');
});
test('handles half servings, unicode fractions, spoon measures, and counts', () => {
  assert.equal(measure(['Gin', '1½ oz', 'source'], 'ml', 2), '90 ml');
  assert.equal(measure(['Syrup', '½ tbsp', 'source'], 'ml', 2), '15 ml');
  assert.equal(measure(['Sugar', '1/2 tsp', 'source'], 'ml', 2), '5 ml');
  assert.equal(measure(['Mint', '8 leaves', 'source'], 'ml', 0.5), '4 leaves');
  assert.equal(measure(['Gin', '.5 fl oz', 'source'], 'ml', 4), '60 ml');
  assert.equal(measure(['Juice', '1/4 cup', 'source'], 'ml', 2), '120 ml');
  assert.equal(measure(['Bitters', 2, 'dashes'], 'oz', 0.5), '1 dashes');
});
test('does not invent quantities for ranges, missing measures, or invalid fractions', () => {
  assert.equal(measure(['Soda', '1-2 oz', 'source'], 'ml', 4), '1-2 oz (per serving)');
  assert.equal(measure(['Soda', '', 'source'], 'oz', 2), 'To taste / as directed (per serving)');
  assert.equal(measure(['Gin', '1/0 oz', 'source'], 'ml', 2), '1/0 oz (per serving)');
});
const ok = (drinks = [record]) => ({ ok: true, status: 200, json: async () => ({ drinks }) });
const status = (code) => ({ ok: false, status: code, json: async () => ({}) });
const offlineFetch = async () => {
  throw Error('offline');
};
async function withTempDir(run) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'drinker-test-'));
  try {
    await run(dir);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
}

test('deduplicates imports, caches, coalesces requests, and recovers from offline state', () =>
  withTempDir(async (dir) => {
    const cacheFile = path.join(dir, 'cache.json');
    const urls = [];
    const fetcher = async (url) => {
      urls.push(url);
      return ok();
    };
    const { getCatalog } = createCatalogService({ fetcher, cacheFile, getApiKey: () => 'abc123' });
    const [a, b] = await Promise.all([getCatalog(), getCatalog()]);
    assert.equal(a.drinks.length, 1);
    assert.equal(b.drinks.length, 1);
    assert.equal(urls.length, queries.length);
    assert.ok(urls.every((u) => u.startsWith('https://www.thecocktaildb.com/api/json/v1/abc123/')));
    await getCatalog();
    assert.equal(urls.length, queries.length);
    await getCatalog({ force: true });
    assert.equal(urls.length, queries.length * 2, 'an explicit update always fetches');
    await fs.writeFile(cacheFile, JSON.stringify({ ...a, updatedAt: '2020-01-01T00:00:00Z' }));
    const offline = createCatalogService({
      cacheFile,
      fetcher: offlineFetch,
      getApiKey: () => 'abc123',
    });
    assert.equal((await offline.getCatalog()).stale, true);
    const empty = createCatalogService({
      cacheFile: path.join(dir, 'missing.json'),
      fetcher: offlineFetch,
      getApiKey: () => 'abc123',
    });
    await assert.rejects(empty.getCatalog(), /unavailable/);
  }));

test('without an API key nothing is fetched and cached recipes are not served', () =>
  withTempDir(async (dir) => {
    const cacheFile = path.join(dir, 'cache.json');
    let key = 'abc123';
    let calls = 0;
    const service = createCatalogService({
      cacheFile,
      getApiKey: () => key,
      fetcher: async () => {
        calls++;
        return ok();
      },
    });
    assert.equal((await service.getCatalog()).drinks.length, 1);
    key = null;
    const result = await service.getCatalog();
    assert.equal(result.needsKey, true);
    assert.deepEqual(result.drinks, []);
    assert.equal(calls, queries.length);
  }));

test('a collection saved by an older version refreshes straight away', () =>
  withTempDir(async (dir) => {
    const cacheFile = path.join(dir, 'cache.json');
    const fresh = new Date().toISOString();
    await fs.writeFile(cacheFile, JSON.stringify({ drinks: [record], updatedAt: fresh }));
    let calls = 0;
    const service = createCatalogService({
      cacheFile,
      getApiKey: () => 'abc123',
      fetcher: async () => {
        calls++;
        return ok();
      },
    });
    await service.getCatalog();
    assert.equal(calls, queries.length);
    await service.getCatalog();
    assert.equal(calls, queries.length, 'the refreshed collection is current');
  }));

test('a rejected key is reported as invalid-key, even when a cache exists', () =>
  withTempDir(async (dir) => {
    const cacheFile = path.join(dir, 'cache.json');
    await fs.writeFile(
      cacheFile,
      JSON.stringify({ drinks: [record], updatedAt: '2020-01-01T00:00:00Z', partial: false }),
    );
    const service = createCatalogService({
      cacheFile,
      getApiKey: () => 'wrong',
      fetcher: async () => status(404),
    });
    await assert.rejects(service.getCatalog(), (error) => error.code === 'invalid-key');
  }));

test('a persistently failing query does not refetch on every request', () =>
  withTempDir(async (dir) => {
    let clock = Date.parse('2026-12-01T00:00:00Z');
    let calls = 0;
    const service = createCatalogService({
      cacheFile: path.join(dir, 'cache.json'),
      getApiKey: () => 'abc123',
      now: () => clock,
      fetcher: async (url) => {
        calls++;
        return url.endsWith('f=r') ? status(500) : ok();
      },
    });
    const first = await service.getCatalog();
    assert.equal(first.partial, true);
    assert.equal(calls, queries.length);
    for (let i = 0; i < 5; i++) await service.getCatalog();
    assert.equal(calls, queries.length, 'cached partial result is reused within the retry window');
    await service.getCatalog({ force: true });
    assert.equal(calls, queries.length * 2, 'an explicit retry refetches');
    clock += 61 * 60 * 1000;
    await service.getCatalog();
    assert.equal(calls, queries.length * 3, 'retries automatically after the window');
  }));

test('verifyKey accepts a working key and distinguishes rejected keys from network failures', async () => {
  await verifyKey('abc123', async () => ok());
  await assert.rejects(
    verifyKey('abc123', async () => status(404)),
    (e) => e.code === 'invalid-key',
  );
  await assert.rejects(verifyKey('abc123', offlineFetch), (e) => e.code === 'unreachable');
  await assert.rejects(
    verifyKey('bad key/../', async () => ok()),
    (e) => e.code === 'invalid-key',
  );
});

test('key store encrypts when the OS allows it and clears cleanly', () =>
  withTempDir(async (dir) => {
    const file = path.join(dir, 'api-key.json');
    const crypto = {
      isEncryptionAvailable: () => true,
      encryptString: (s) => Buffer.from([...s].reverse().join('')),
      decryptString: (b) => [...b.toString()].reverse().join(''),
    };
    const store = createKeyStore({ file, crypto });
    assert.deepEqual(store.status(), { hasKey: false, encrypted: true });
    store.set('secret123');
    const raw = await fs.readFile(file, 'utf8');
    assert.ok(!raw.includes('secret123'));
    assert.equal(createKeyStore({ file, crypto }).get(), 'secret123');
    store.clear();
    assert.equal(createKeyStore({ file, crypto }).get(), null);
  }));

test('spirit classification ignores flavored liqueurs and partial words', () => {
  const classify = (...names) => classifyIngredients(names.map((n) => [n]));
  assert.deepEqual(classify('Sloe gin'), ['Other']);
  assert.deepEqual(classify('Apricot brandy', 'Gin'), ['Gin']);
  assert.deepEqual(classify('Rye whiskey'), ['Whiskey']);
  assert.deepEqual(classify('Ginger ale'), ['Other']);
  assert.deepEqual(classify('Cognac'), ['Brandy']);
});

test('duplicates hide repeated names but never a drink you use', () => {
  const Catalog = require('../src/catalog.js');
  const d = (id, name, n) => ({
    id,
    name,
    source: 'TheCocktailDB',
    sourceId: id.slice(5),
    ingredients: Array.from({ length: n }, () => ['x']),
  });
  const list = [
    d('tcdb-20', 'Vodka And Tonic', 2),
    d('tcdb-10', 'Vodka Tonic', 3),
    d('tcdb-30', 'Kir', 2),
    d('tcdb-31', 'Kir Royale', 2),
    { id: 'mine', name: 'Vodka Tonic', ingredients: [] },
  ];
  assert.equal(Catalog.nameKey('Vodka & Tonic'), 'vodka tonic');
  assert.deepEqual([...Catalog.duplicates(list)], ['tcdb-20'], 'keeps the fuller recipe');
  assert.deepEqual([...Catalog.duplicates(list, new Set(['tcdb-20']))], ['tcdb-10']);
  assert.deepEqual(
    [...Catalog.duplicates(list, new Set(['tcdb-20', 'tcdb-10']))],
    [],
    'both kept when both are in use',
  );
});
