/* Party planning: the saved plan, a combined shopping list, and batching instructions. */
(function (root) {
  const Bar = root.Bar ?? (typeof require === 'function' ? require('./bar.js') : null);
  const Catalog = root.Catalog ?? (typeof require === 'function' ? require('./catalog.js') : null);

  const MAX_ITEMS = 40;
  const BOTTLE_ML = 750;
  const STIRRED_DILUTION = 0.2;
  const SHAKEN_DILUTION = 0.25;
  const CARBONATED =
    /soda|tonic|sparkling|prosecco|champagne|cava|ginger (beer|ale)|cola|coke|sprite|7.?up|beer|lager|\bcider\b/;
  const BOTTLED = ['Spirits', 'Liqueurs & wine'];

  const int = (value, min, max, fallback) => {
    const n = Math.round(Number(value));
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
  };
  const empty = () => ({ title: '', guests: 8, perGuest: 2, items: [] });

  /** Validates a stored plan, dropping anything malformed. */
  function sanitize(raw) {
    const plan = empty();
    if (!raw || typeof raw !== 'object') return plan;
    plan.title =
      typeof raw.title === 'string' ? raw.title.replace(/\s+/g, ' ').trim().slice(0, 80) : '';
    plan.guests = int(raw.guests, 1, 500, plan.guests);
    plan.perGuest = int(raw.perGuest, 1, 10, plan.perGuest);
    const seen = new Set();
    for (const item of Array.isArray(raw.items) ? raw.items : []) {
      if (!item || typeof item.id !== 'string' || item.id.length > 120 || seen.has(item.id))
        continue;
      seen.add(item.id);
      plan.items.push({ id: item.id, servings: int(item.servings, 1, 999, 1) });
      if (plan.items.length >= MAX_ITEMS) break;
    }
    return plan;
  }

  /** Spreads guests × drinks per guest across the planned drinks, rounding up. */
  function splitEvenly(plan) {
    if (!plan.items.length) return plan;
    const each = Math.max(1, Math.ceil((plan.guests * plan.perGuest) / plan.items.length));
    return { ...plan, items: plan.items.map((i) => ({ ...i, servings: each })) };
  }

  /**
   * Adds up every ingredient across `entries` ([{ drink, servings }]). Amounts that can't be
   * measured (a pinch, "to top") are listed as needed. `have` says whether the shelf covers it.
   */
  function shoppingList(
    entries,
    { inventory = [], extra = {}, swaps = false, categoryOf = Bar.category } = {},
  ) {
    const rows = new Map();
    const shelf = [...inventory].map(Bar.canonical);
    // On the shelf, or (with swaps allowed) covered by a close swap such as Cointreau for triple sec.
    const coverage = (key) => {
      if (shelf.some((x) => Bar.matches(x, key, extra))) return { have: true, swap: null };
      const swap = swaps
        ? (shelf.find((x) => Bar.swapsFor(key).some((s) => Bar.matches(x, s, extra))) ?? null)
        : null;
      return { have: Boolean(swap), swap };
    };
    for (const { drink, servings } of entries) {
      for (const ingredient of drink.ingredients) {
        if (Bar.assumed(ingredient[0])) continue;
        const key = Bar.canonical(ingredient[0]);
        if (!rows.has(key))
          rows.set(key, {
            key,
            name: ingredient[0],
            ml: 0,
            counts: {},
            asNeeded: false,
            drinks: [],
            category: categoryOf(key),
            ...coverage(key),
          });
        const row = rows.get(key);
        if (!row.drinks.includes(drink.name)) row.drinks.push(drink.name);
        const amount = Catalog.parseMeasure(ingredient);
        if (!amount) row.asNeeded = true;
        else if (amount.ml) row.ml += amount.ml * servings;
        else {
          const unit = amount.unit.toLowerCase();
          row.counts[unit] = (row.counts[unit] ?? 0) + amount.count * servings;
        }
      }
    }
    const order = Bar.categories;
    return [...rows.values()]
      .map((row) => ({
        ...row,
        bottles:
          BOTTLED.includes(row.category) && row.ml ? Math.ceil((row.ml / BOTTLE_ML) * 10) / 10 : 0,
      }))
      .sort(
        (a, b) =>
          order.indexOf(a.category) - order.indexOf(b.category) || a.name.localeCompare(b.name),
      );
  }

  /**
   * How to batch one drink for `servings`. Carbonated ingredients are added per glass, not
   * batched. Stirred drinks get water for dilution, so the batch can be poured straight from the
   * fridge; shaken drinks are batched without ice and shaken a few at a time.
   */
  function batchPlan(drink, servings) {
    const ingredients = [];
    const topUps = [];
    let liquid = 0;
    for (const ingredient of drink.ingredients) {
      if (Bar.assumed(ingredient[0])) continue;
      const amount = Catalog.parseMeasure(ingredient);
      const line = {
        name: ingredient[0],
        ml: amount?.ml ? amount.ml * servings : 0,
        count: amount?.count ? amount.count * servings : 0,
        unit: amount?.unit ?? '',
        original: ingredient[2] === 'source' ? ingredient[1] : '',
      };
      if (CARBONATED.test(Bar.canonical(ingredient[0]))) topUps.push({ ...line, perGlass: amount });
      else {
        ingredients.push(line);
        liquid += line.ml;
      }
    }
    const style =
      drink.method === 'Stir' ? 'stirred' : drink.method === 'Shake' ? 'shaken' : 'built';
    const water =
      style === 'stirred'
        ? Math.round(liquid * STIRRED_DILUTION)
        : style === 'shaken'
          ? Math.round(liquid * SHAKEN_DILUTION)
          : 0;
    return {
      style,
      ingredients,
      topUps,
      liquid,
      water,
      perGlass: servings ? liquid / servings : 0,
    };
  }

  const api = { sanitize, splitEvenly, shoppingList, batchPlan, empty, MAX_ITEMS, BOTTLE_ML };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Party = api;
})(globalThis);
