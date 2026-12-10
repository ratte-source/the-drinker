const fs = require('node:fs/promises');
const path = require('node:path');

const API_ROOT = 'https://www.thecocktaildb.com/api/json/v1/';
const FRESH_MS = 24 * 60 * 60 * 1000;
const RETRY_MS = 60 * 60 * 1000;
const TIMEOUT_MS = 10000;
const queries = [
  'old fashioned',
  'margarita',
  'negroni',
  'daiquiri',
  'espresso martini',
  'whiskey sour',
  'mojito',
  'martini',
  'paloma',
  'moscow mule',
  'spritz',
  'gin',
  'rum',
  'vodka',
  'tequila',
  'bourbon',
];

class CatalogError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

const isKeyShaped = (key) => typeof key === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(key);
const searchUrl = (key, query) =>
  API_ROOT + encodeURIComponent(key) + '/search.php?s=' + encodeURIComponent(query);

/**
 * Checks a TheCocktailDB key with one search. TheCocktailDB answers unknown keys with HTTP 404.
 * Resolves on success; rejects with code 'invalid-key' or 'unreachable'.
 */
async function verifyKey(key, fetcher = fetch) {
  if (!isKeyShaped(key))
    throw new CatalogError('invalid-key', 'API keys contain only letters, numbers, - and _.');
  let res;
  try {
    res = await fetcher(searchUrl(key, 'margarita'), { signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch {
    throw new CatalogError('unreachable', 'Could not reach TheCocktailDB. Check your connection.');
  }
  if (res.status === 401 || res.status === 403 || res.status === 404)
    throw new CatalogError('invalid-key', 'TheCocktailDB did not accept this API key.');
  if (!res.ok) throw new CatalogError('unreachable', 'TheCocktailDB is unavailable right now.');
  try {
    const body = await res.json();
    if (body.drinks !== null && !Array.isArray(body.drinks)) throw Error('invalid');
  } catch {
    throw new CatalogError('invalid-key', 'TheCocktailDB did not accept this API key.');
  }
}

/**
 * Loads a bounded discovery collection from TheCocktailDB with the user's own key.
 * The snapshot is cached on disk for offline use; it is only served while a key is configured.
 */
function createCatalogService({ fetcher = fetch, cacheFile, getApiKey, now = Date.now }) {
  let cached = null;
  let pending = null;
  let lastAttempt = 0;

  async function load() {
    if (cached) return;
    try {
      const value = JSON.parse(await fs.readFile(cacheFile, 'utf8'));
      if (
        Array.isArray(value.drinks) &&
        value.drinks.length &&
        Number.isFinite(Date.parse(value.updatedAt))
      )
        cached = value;
    } catch {
      /* No usable cache yet. */
    }
  }

  async function refresh(key) {
    lastAttempt = now();
    const records = new Map();
    let failures = 0;
    let rejected = 0;
    for (let start = 0; start < queries.length; start += 3) {
      await Promise.all(
        queries.slice(start, start + 3).map(async (q) => {
          try {
            const res = await fetcher(searchUrl(key, q), {
              signal: AbortSignal.timeout(TIMEOUT_MS),
            });
            if (res.status === 401 || res.status === 403 || res.status === 404) rejected++;
            if (!res.ok) throw Error('upstream');
            const body = await res.json();
            if (body.drinks !== null && !Array.isArray(body.drinks)) throw Error('invalid');
            for (const r of body.drinks || [])
              if (r?.idDrink && r.strDrink && r.strInstructions) records.set(r.idDrink, r);
          } catch {
            failures++;
          }
        }),
      );
    }
    if (!records.size) {
      if (rejected === queries.length)
        throw new CatalogError('invalid-key', 'TheCocktailDB did not accept your API key.');
      throw new CatalogError('unreachable', 'Recipe provider unavailable');
    }
    // Keep an existing complete snapshot when a refresh only partially succeeds.
    if (failures && cached && !cached.partial) return { ...cached, stale: true, partial: true };
    const value = {
      drinks: [...records.values()],
      updatedAt: new Date(now()).toISOString(),
      partial: failures > 0,
    };
    cached = value;
    try {
      await fs.mkdir(path.dirname(cacheFile), { recursive: true });
      const tmp = cacheFile + '.tmp';
      await fs.writeFile(tmp, JSON.stringify(value));
      await fs.rename(tmp, cacheFile);
    } catch {
      /* In-memory catalog still works on read-only disks. */
    }
    return { ...value, stale: false };
  }

  async function getCatalog({ force = false } = {}) {
    const key = getApiKey();
    if (!key) return { needsKey: true, drinks: [] };
    await load();
    const age = cached ? now() - Date.parse(cached.updatedAt) : Infinity;
    if (cached && age < FRESH_MS && !cached.partial) return { ...cached, stale: false };
    // Don't hammer the provider: after any attempt, reuse what we have for RETRY_MS
    // unless the user explicitly asks to retry.
    if (cached && !force && now() - lastAttempt < RETRY_MS)
      return { ...cached, stale: age >= FRESH_MS };
    if (!pending)
      pending = refresh(key)
        .catch((error) => {
          if (cached && error.code !== 'invalid-key') return { ...cached, stale: true };
          throw error;
        })
        .finally(() => (pending = null));
    return pending;
  }

  /** Call when the key changes so the next request refreshes immediately. */
  function resetThrottle() {
    lastAttempt = 0;
  }

  return { getCatalog, resetThrottle };
}

module.exports = { createCatalogService, verifyKey, isKeyShaped, CatalogError, queries };
