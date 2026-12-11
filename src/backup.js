/* Backup and restore of the user's own data. The API key and recipe cache are never included. */
(function (root) {
  const isNode = typeof module !== 'undefined';
  const Personal = isNode ? require('./personal.js') : root.Personal;
  const Bar = isNode ? require('./bar.js') : root.Bar;
  const Custom = isNode ? require('./custom.js') : root.Custom;
  const Party = isNode ? require('./party.js') : root.Party;
  const Journal = isNode ? require('./journal.js') : root.Journal;
  const Bottles = isNode ? require('./bottles.js') : root.Bottles;
  const CURRENCY = /^[A-Z]{3}$/;

  const FORMAT = 'the-drinker-backup';
  // Version 2 added custom drinks and bar items, version 3 the party plan, version 4 the tasting
  // log, bottle details and close swaps. Older files restore.
  const VERSION = 4;
  const MAX_SAVED = 5000;
  const MAX_BAR = 2000;
  const keys = {
    saved: 'drinker-saved',
    bar: 'drinker-bar',
    units: 'drinker-units',
    ignoreGarnishes: 'drinker-ignore-garnishes',
    neon: 'drinker-neon',
    notebook: 'drinker-notebook-v1',
    customDrinks: 'drinker-custom-drinks-v1',
    customIngredients: 'drinker-custom-ingredients-v1',
    party: 'drinker-party-v1',
    log: 'drinker-log-v1',
    bottles: 'drinker-bottles-v1',
    currency: 'drinker-currency',
    allowSwaps: 'drinker-allow-swaps',
    theme: 'drinker-theme',
  };

  function readJson(storage, key) {
    try {
      return JSON.parse(storage.getItem(key));
    } catch {
      return null;
    }
  }

  /** Cleans untrusted data into the shape the app stores. Unknown or invalid values are dropped. */
  function normalize(raw) {
    const value = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const strings = (list, max, length) =>
      Array.isArray(list)
        ? list.filter((x) => typeof x === 'string' && x.trim() && x.length <= length).slice(0, max)
        : [];
    return {
      saved: [
        ...new Set(strings(value.saved, MAX_SAVED, 100).filter((id) => /^[a-z0-9-]+$/i.test(id))),
      ],
      bar: [...new Set(strings(value.bar, MAX_BAR, 120).map(Bar.canonical))].filter(Boolean),
      units: value.units === 'ml' ? 'ml' : 'oz',
      ignoreGarnishes: value.ignoreGarnishes !== false,
      neon: typeof value.neon === 'boolean' ? value.neon : null,
      notebook: { ...Personal.sanitize(value.notebook) },
      customDrinks: Custom.sanitizeDrinks(value.customDrinks),
      customIngredients: Custom.sanitizeIngredients(value.customIngredients),
      party: Party.sanitize(value.party),
      log: Journal.sanitize(value.log),
      bottles: Bottles.sanitize(value.bottles),
      currency:
        typeof value.currency === 'string' && CURRENCY.test(value.currency)
          ? value.currency
          : 'USD',
      allowSwaps: value.allowSwaps !== false,
      // "speakeasy" is the light theme's name in 0.9.0 backups.
      theme: value.theme === 'latte' || value.theme === 'speakeasy' ? 'latte' : 'neon',
    };
  }

  /** Reads everything the user has created from storage (localStorage or a stand-in). */
  function collect(storage, now = new Date()) {
    return {
      format: FORMAT,
      version: VERSION,
      exportedAt: now.toISOString(),
      data: normalize({
        saved: readJson(storage, keys.saved),
        bar: readJson(storage, keys.bar),
        units: readJson(storage, keys.units),
        ignoreGarnishes: readJson(storage, keys.ignoreGarnishes),
        neon: readJson(storage, keys.neon),
        notebook: readJson(storage, keys.notebook),
        customDrinks: readJson(storage, keys.customDrinks),
        customIngredients: readJson(storage, keys.customIngredients),
        party: readJson(storage, keys.party),
        log: readJson(storage, keys.log),
        bottles: readJson(storage, keys.bottles),
        currency: readJson(storage, keys.currency),
        allowSwaps: readJson(storage, keys.allowSwaps),
        theme: readJson(storage, keys.theme),
      }),
    };
  }

  /**
   * Parses a backup file. Also accepts a raw copy of the old browser version's localStorage
   * (an object of "drinker-*" keys whose values are JSON strings), to bring that data across.
   */
  function parse(text) {
    let value;
    try {
      value = JSON.parse(text);
    } catch {
      throw Error('This file is not a The Drinker backup (it is not valid JSON).');
    }
    if (!value || typeof value !== 'object' || Array.isArray(value))
      throw Error('This file is not a The Drinker backup.');
    if (value.format === FORMAT) {
      if (!Number.isInteger(value.version) || value.version > VERSION)
        throw Error(
          'This backup was made by a newer version of The Drinker. Update the app first.',
        );
      const exportedAt = Date.parse(value.exportedAt);
      return {
        source: 'backup',
        exportedAt: Number.isFinite(exportedAt) ? new Date(exportedAt).toISOString() : null,
        data: normalize(value.data),
      };
    }
    if (Object.values(keys).some((key) => key in value)) {
      const field = (key) => {
        const raw = value[key];
        if (typeof raw !== 'string') return raw ?? null;
        try {
          return JSON.parse(raw);
        } catch {
          return null;
        }
      };
      return {
        source: 'browser',
        exportedAt: null,
        data: normalize(
          Object.fromEntries(Object.entries(keys).map(([name, key]) => [name, field(key)])),
        ),
      };
    }
    throw Error('This file is not a The Drinker backup.');
  }

  /** Replaces the stored data with `data`. Restores the previous values if a write fails. */
  function apply(storage, data) {
    const clean = normalize(data);
    const previous = Object.fromEntries(
      Object.values(keys).map((key) => [key, storage.getItem(key)]),
    );
    try {
      storage.setItem(keys.saved, JSON.stringify(clean.saved));
      storage.setItem(keys.bar, JSON.stringify(clean.bar));
      storage.setItem(keys.units, JSON.stringify(clean.units));
      storage.setItem(keys.ignoreGarnishes, JSON.stringify(clean.ignoreGarnishes));
      if (clean.neon === null) storage.removeItem(keys.neon);
      else storage.setItem(keys.neon, JSON.stringify(clean.neon));
      storage.setItem(keys.notebook, JSON.stringify(clean.notebook));
      storage.setItem(keys.customDrinks, JSON.stringify(clean.customDrinks));
      storage.setItem(keys.customIngredients, JSON.stringify(clean.customIngredients));
      storage.setItem(keys.party, JSON.stringify(clean.party));
      storage.setItem(keys.log, JSON.stringify(clean.log));
      storage.setItem(keys.bottles, JSON.stringify(clean.bottles));
      storage.setItem(keys.currency, JSON.stringify(clean.currency));
      storage.setItem(keys.allowSwaps, JSON.stringify(clean.allowSwaps));
      storage.setItem(keys.theme, JSON.stringify(clean.theme));
    } catch (error) {
      for (const [key, raw] of Object.entries(previous)) {
        try {
          if (raw === null) storage.removeItem(key);
          else storage.setItem(key, raw);
        } catch {
          /* Best effort. */
        }
      }
      throw Error('Could not restore: local storage is unavailable or full.');
    }
  }

  /** Counts shown before a restore, so the user knows what they're about to load. */
  function summarize(data) {
    const drinks = Object.values(data.notebook);
    return {
      saved: data.saved.length,
      bar: data.bar.length,
      notes: drinks.filter((e) => e.notes.trim()).length,
      versions: drinks.reduce((sum, e) => sum + e.versions.length, 0),
      customDrinks: data.customDrinks.length,
      customIngredients: data.customIngredients.length,
      party: data.party.items.length,
      log: data.log.length,
      bottles: Object.keys(data.bottles).length,
    };
  }

  function isEmpty(data) {
    const s = summarize(data);
    return Object.values(s).every((count) => count === 0);
  }

  const api = { FORMAT, VERSION, keys, normalize, collect, parse, apply, summarize, isEmpty };
  if (isNode) module.exports = api;
  else root.Backup = api;
})(globalThis);
