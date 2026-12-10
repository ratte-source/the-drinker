const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { createPhotoCache } = require('../electron/photo-cache.cjs');
const { queries } = require('../electron/catalog-service.cjs');

const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xd9]);
const image = () => ({
  ok: true,
  headers: new Headers({ 'content-type': 'image/jpeg' }),
  arrayBuffer: async () => jpeg,
});

async function setup(options = {}) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'drinker-photos-'));
  const urls = [];
  let key = true;
  const cache = createPhotoCache({
    dir: path.join(dir, 'photos'),
    fetcher: async (url) => {
      urls.push(url);
      return options.fail?.(url) ? { ok: false, headers: new Headers() } : image();
    },
    getUrl: (id) => `https://www.thecocktaildb.com/images/media/drink/${id}.jpg`,
    listIds: async () => ['11', '12', '13'],
    hasKey: () => key,
  });
  return { dir, urls, cache, setKey: (value) => (key = value) };
}

test('the import covers every first letter and digit', () => {
  for (const c of 'abcdefghijklmnopqrstuvwxyz0123456789') assert.ok(queries.includes('f=' + c));
});

test('photos download once, are saved, and need a key', async () => {
  const { dir, urls, cache, setKey } = await setup();
  try {
    const [a, b] = await Promise.all([cache.get('11'), cache.get('11')]);
    assert.deepEqual(a, jpeg);
    assert.deepEqual(b, jpeg);
    assert.deepEqual(urls, ['https://www.thecocktaildb.com/images/media/drink/11.jpg/large']);
    assert.deepEqual(await cache.get('11'), jpeg);
    assert.equal(urls.length, 1, 'served from disk the second time');
    assert.equal(await cache.get('../11'), null);
    setKey(false);
    assert.equal(await cache.get('11'), null, 'no photos without a key');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('downloadAll fetches what is missing, reports failures, and clear removes everything', async () => {
  const { dir, cache } = await setup({ fail: (url) => url.includes('/13.jpg') });
  try {
    await cache.get('11');
    const progress = [];
    const result = await cache.downloadAll((p) => progress.push(p));
    assert.equal(result.total, 2);
    assert.equal(result.failed, 1);
    assert.equal(progress.at(-1).done, 2);
    const status = await cache.status();
    assert.equal(status.saved, 2);
    assert.equal(status.total, 3);
    assert.ok(status.bytes > 0);
    await cache.clear();
    assert.equal((await cache.status()).saved, 0);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
