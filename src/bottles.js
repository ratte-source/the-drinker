/* Bottle details for items on the shelf: how full, when opened, size and price. All optional. */
(function (root) {
  const Bar = root.Bar ?? (typeof require === 'function' ? require('./bar.js') : null);
  const Catalog = root.Catalog ?? (typeof require === 'function' ? require('./catalog.js') : null);

  const LEVELS = [100, 75, 50, 25, 10];
  const LOW = 25;
  const DAY = 24 * 60 * 60 * 1000;
  // Rough keeping times once opened, for things that don't last like spirits do.
  const shelfLives = [
    [
      /irish cream|baileys|cream liqueur|advocaat/,
      180,
      'Cream liqueurs keep about six months once opened, best in the fridge.',
    ],
    [
      /champagne|prosecco|cava|sparkling wine|\bwine\b/,
      3,
      'Sparkling and still wine last a few days once opened, stoppered in the fridge.',
    ],
    [/juice/, 4, 'Fresh juice is best within a few days, kept cold.'],
    [/\bcream\b|\bmilk\b|egg/, 5, 'Keep it in the fridge and use it within a few days.'],
    [
      /vermouth|lillet|cocchi|aperitivo|dubonnet|sherry|\bport\b|madeira/,
      30,
      'Keep it in the fridge; it tastes best within about a month of opening.',
    ],
    [/syrup|grenadine|orgeat/, 30, 'Home-made syrups keep about a month in the fridge.'],
  ];

  const isDate = (value) =>
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value));
  const number = (value, min, max) => {
    const n = Number(value);
    return value !== null && value !== '' && Number.isFinite(n) && n >= min && n <= max ? n : null;
  };

  /** Validates stored details: { [canonical name]: { level, opened, size, price } }. */
  function sanitize(raw) {
    const out = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    for (const [rawKey, value] of Object.entries(raw).slice(0, 2000)) {
      const key = Bar.canonical(rawKey);
      if (!key || key.length > 120 || !value || typeof value !== 'object') continue;
      const level = number(value.level, 0, 100);
      const details = {
        level: level === null ? null : Math.round(level),
        opened: isDate(value.opened) ? value.opened : null,
        size: number(value.size, 1, 20000),
        price: number(value.price, 0, 1e6),
      };
      if (Object.values(details).some((v) => v !== null)) out[key] = details;
    }
    return out;
  }

  function shelfLife(key) {
    const name = Bar.canonical(key);
    const rule = shelfLives.find(([pattern]) => pattern.test(name));
    return rule ? { days: rule[1], tip: rule[2] } : null;
  }

  /** What needs attention: { low, opened (days), stale, tip }. */
  function status(key, details, now = Date.now()) {
    const d = details ?? {};
    const life = shelfLife(key);
    const days = d.opened ? Math.floor((now - Date.parse(d.opened + 'T00:00:00')) / DAY) : null;
    return {
      low: d.level !== null && d.level !== undefined && d.level <= LOW,
      opened: days,
      stale: Boolean(life && days !== null && days > life.days),
      tip: life?.tip ?? '',
    };
  }

  /**
   * Cost of one serving from the bottles you've priced. Uses the shelf item each ingredient
   * comes from (bourbon for "whiskey"). Returns { cost, priced, measured }.
   */
  function drinkCost(drink, availability, bottles) {
    let cost = 0;
    let priced = 0;
    let measured = 0;
    const source = new Map(
      [...availability.matched, ...(availability.swapped ?? [])].map((m) => [
        m.ingredient,
        m.using,
      ]),
    );
    for (const ingredient of drink.ingredients) {
      if (Bar.assumed(ingredient[0])) continue;
      const amount = Catalog.parseMeasure(ingredient);
      if (!amount?.ml) continue;
      measured++;
      const bottle = bottles[source.get(ingredient[0])];
      if (!bottle?.price || !bottle?.size) continue;
      cost += (amount.ml / bottle.size) * bottle.price;
      priced++;
    }
    return { cost, priced, measured };
  }

  const api = { sanitize, shelfLife, status, drinkCost, LEVELS, LOW };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Bottles = api;
})(globalThis);
