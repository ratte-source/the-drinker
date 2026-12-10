/* The user's own creations: drinks made from scratch and bar items the catalog doesn't know. */
(function (root) {
  const isNode = typeof module !== 'undefined';
  const Personal = isNode ? require('./personal.js') : root.Personal;
  const Bar = isNode ? require('./bar.js') : root.Bar;
  const Catalog = isNode ? require('./catalog.js') : root.Catalog;

  const MAX_DRINKS = 500;
  const MAX_INGREDIENTS = 500;
  const isDrinkId = (id) => typeof id === 'string' && /^custom-[a-z0-9-]{1,64}$/i.test(id);
  const isRecipeId = (id) => typeof id === 'string' && /^[a-z0-9-]{1,100}$/i.test(id);
  const text = (x, max) =>
    typeof x === 'string' ? x.trim().replace(/\s+/g, ' ').slice(0, max) : '';

  function newDrinkId() {
    return 'custom-' + root.crypto.randomUUID();
  }

  /** Validates a custom drink. Throws an Error with a message the user can act on. */
  function validateDrink(input) {
    if (!input || typeof input !== 'object') throw Error('This drink could not be read.');
    if (!text(input.name, 80)) throw Error('Give your drink a name.');
    if (!isDrinkId(input.id)) throw Error('Drink ID is required.');
    const fields = Personal.validateVersion({ ...input, title: input.name });
    const created = Date.parse(input.createdAt);
    return {
      id: input.id,
      name: text(input.name, 80),
      description: text(input.description, 200),
      glass: fields.glass,
      method: fields.method,
      steps: fields.steps,
      ingredients: fields.ingredients,
      basedOn: isRecipeId(input.basedOn) && input.basedOn !== input.id ? input.basedOn : null,
      createdAt: Number.isFinite(created) ? new Date(created).toISOString() : null,
      // A photo's version stamp; the image itself lives in the app's user-data folder.
      ...(typeof input.photo === 'string' && /^\d{1,16}$/.test(input.photo)
        ? { photo: input.photo }
        : {}),
    };
  }

  function sanitizeDrinks(list) {
    const out = [];
    const ids = new Set();
    for (const raw of Array.isArray(list) ? list.slice(0, MAX_DRINKS) : []) {
      try {
        const drink = validateDrink(raw);
        if (ids.has(drink.id)) continue;
        ids.add(drink.id);
        out.push(drink);
      } catch {
        /* Skip invalid entries. */
      }
    }
    return out;
  }

  /**
   * Turns a stored custom drink into the same shape as catalog drinks, for cards and recipes.
   * `rules` (from rulesFor) lets your own items count toward a spirit: Rittenhouse → Whiskey.
   */
  function toDrink(custom, rules = {}) {
    const bases = Catalog.classifyIngredients(
      custom.ingredients.map((i) => [rules[Bar.canonical(i[0])]?.[0] ?? i[0]]),
    );
    return {
      id: custom.id,
      name: custom.name,
      base: bases[0],
      bases,
      description:
        custom.description ||
        custom.ingredients
          .slice(0, 3)
          .map((i) => i[0])
          .join(' · '),
      method: custom.method,
      glass: custom.glass,
      steps: custom.steps,
      ingredients: custom.ingredients.map((i) => [...i]),
      shape: Catalog.shapeFor(custom.glass),
      bg: '#d9c9e6',
      color: '#b06ad6',
      garnish: '#e3a64b',
      custom: true,
      basedOn: custom.basedOn,
      photo: custom.photo ?? null,
    };
  }

  /** Validates a custom bar item: { name, category, countsAs }. */
  function validateIngredient(input) {
    const name = text(input?.name, 60);
    if (!name) throw Error('Give the item a name.');
    const key = Bar.canonical(name);
    if (Bar.assumed(key)) throw Error('Ice and water are always included; no need to add them.');
    let countsAs = typeof input.countsAs === 'string' ? Bar.canonical(input.countsAs) : '';
    if (!countsAs || countsAs === key || countsAs.length > 120) countsAs = null;
    // Unknown names take the shelf of what they count as (Rittenhouse → rye whiskey → Spirits).
    const guessed =
      Bar.category(key) === 'Other' && countsAs ? Bar.category(countsAs) : Bar.category(key);
    const category = Bar.categories.includes(input.category) ? input.category : guessed;
    return { key, name, category, countsAs };
  }

  function sanitizeIngredients(list) {
    const out = [];
    const keys = new Set();
    for (const raw of Array.isArray(list) ? list.slice(0, MAX_INGREDIENTS) : []) {
      try {
        const item = validateIngredient(raw);
        if (keys.has(item.key)) continue;
        keys.add(item.key);
        out.push(item);
      } catch {
        /* Skip invalid entries. */
      }
    }
    return out;
  }

  /** The extra matching rules for Bar.availability, e.g. { rittenhouse: ['rye whiskey'] }. */
  function rulesFor(ingredients) {
    return Object.fromEntries(
      ingredients.filter((i) => i.countsAs).map((i) => [i.key, [i.countsAs]]),
    );
  }

  const api = {
    MAX_DRINKS,
    newDrinkId,
    validateDrink,
    sanitizeDrinks,
    toDrink,
    validateIngredient,
    sanitizeIngredients,
    rulesFor,
  };
  if (isNode) module.exports = api;
  else root.Custom = api;
})(globalThis);
