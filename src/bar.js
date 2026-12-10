/* Conservative pantry rules: aliases are equivalent; families match in one direction. */
(function (root) {
  const aliases = {
    whisky: 'whiskey',
    'blended whisky': 'blended whiskey',
    'light rum': 'white rum',
    'silver rum': 'white rum',
    'sugar syrup': 'simple syrup',
    'sugar sirup': 'simple syrup',
    soda: 'soda water',
    'club soda': 'soda water',
    'carbonated water': 'soda water',
    'fresh lime juice': 'lime juice',
    'fresh lemon juice': 'lemon juice',
    'fresh orange juice': 'orange juice',
    'mint leaves': 'mint',
    'angostura bitters': 'angostura bitters',
  };
  function canonical(value) {
    const text = String(value)
      .normalize('NFKC')
      .toLowerCase()
      .trim()
      .replace(/[’']/g, '')
      .replace(/[-_]/g, ' ')
      .replace(/\s+/g, ' ');
    return aliases[text] || text;
  }
  const parents = {
    bourbon: ['whiskey'],
    'rye whiskey': ['whiskey'],
    scotch: ['whiskey'],
    'blended whiskey': ['whiskey'],
    'white rum': ['rum'],
    'dark rum': ['rum'],
    'gold rum': ['rum'],
    'aged rum': ['rum'],
    'london dry gin': ['gin'],
    'blanco tequila': ['tequila'],
    'silver tequila': ['tequila'],
    'reposado tequila': ['tequila'],
    cognac: ['brandy'],
  };
  /**
   * `extra` holds the user's own rules, e.g. { rittenhouse: ['rye whiskey'] }. A custom item
   * satisfies what it counts as, and that ingredient's own families (rye whiskey → whiskey).
   */
  function matches(have, need, extra = {}) {
    have = canonical(have);
    need = canonical(need);
    if (have === need) return true;
    const direct = [...(extra[have] || []), ...(parents[have] || [])];
    return direct.some((p) => p === need || (parents[p] || []).includes(need));
  }
  function assumed(name) {
    return /^(water|ice|ice cubes|crushed ice)$/i.test(canonical(name));
  }
  function optional(ingredient) {
    const name = canonical(ingredient[0]);
    const measure = String(ingredient[1] || '');
    return (
      /garnish|optional/i.test(measure) ||
      /^(orange|lemon|lime) (peel|twist|slice|wedge)s?$/.test(name)
    );
  }
  function availability(drink, inventory, ignoreGarnishes = true, extra = {}) {
    const items = [...inventory].map(canonical);
    const missing = [],
      skipped = [],
      matched = [];
    for (const i of drink.ingredients) {
      if (assumed(i[0])) continue;
      if (ignoreGarnishes && optional(i)) {
        skipped.push(i[0]);
        continue;
      }
      const found = items.find((x) => matches(x, i[0], extra));
      if (found) matched.push({ ingredient: i[0], using: found });
      else if (!missing.some((x) => canonical(x) === canonical(i[0]))) missing.push(i[0]);
    }
    return { missing, skipped, matched, ready: missing.length === 0 };
  }
  function label(key) {
    return key.replace(/\b\w/g, (c) => c.toUpperCase());
  }
  function steps(text) {
    return String(text)
      .split(/(?:\r?\n)+|(?<=[.!?])\s+(?=[A-Z])/)
      .map((x) => x.trim())
      .filter(Boolean);
  }
  // Shelf groups for the bar view. Order matters: specific rules run before broad ones.
  const categories = [
    'Spirits',
    'Liqueurs & wine',
    'Bitters',
    'Mixers & juices',
    'Fresh & garnish',
    'Other',
  ];
  const categoryRules = [
    ['Bitters', /\bbitters\b/],
    ['Mixers & juices', /ginger (beer|ale)|root beer/],
    [
      'Liqueurs & wine',
      /liqueur|schnapps|triple sec|cointreau|curacao|vermouth|campari|aperol|amaretto|chartreuse|kahlua|baileys|irish cream|sambuca|galliano|frangelico|grand marnier|creme de|drambuie|benedictine|maraschino|sherry|\bport\b|wine|prosecco|champagne|cider|\bbeer\b|lager|\bale\b|lillet|sloe gin|(apricot|cherry|peach|blackberry|coffee) brandy|midori|pimm|limoncello|jagermeister|ouzo|\banis|pernod|cachaca liqueur|st germain|elderflower/,
    ],
    [
      'Spirits',
      /\bgin\b|whisk|bourbon|\brye\b|scotch|\brum\b|vodka|tequila|mezcal|brandy|cognac|armagnac|pisco|cachaca|absinthe|everclear|grain alcohol|moonshine|applejack|calvados|genever/,
    ],
    [
      'Mixers & juices',
      /juice|soda|tonic|\bcola\b|coke|sprite|7.up|lemonade|syrup|grenadine|sour mix|\bwater\b|\bcream\b|\bmilk\b|sugar|coffee|espresso|\btea\b|honey|puree|nectar|red bull|energy drink|agave/,
    ],
    [
      'Fresh & garnish',
      /lime|lemon|orange|grapefruit|mint|olive|cherr|salt|pepper|\begg|cucumber|basil|rosemary|thyme|berr|pineapple|banana|apple|peach|mango|nutmeg|cinnamon|clove|celery|ginger|zest|peel|twist|wedge|slice|fruit/,
    ],
  ];
  function category(name) {
    const text = canonical(name);
    return categoryRules.find(([, pattern]) => pattern.test(text))?.[0] ?? 'Other';
  }
  /**
   * What to buy next. Ranks single ingredients by how many drinks they make ready (drinks that
   * are missing only that), and pairs by the drinks they make ready together. A specific bottle
   * covers its family, so white rum also unlocks drinks that just need rum.
   * Returns { singles: [{ key, unlocks, closer }], pairs: [{ keys, unlocks }] }, with drinks
   * in `unlocks` and `closer` counting drinks that would then be one ingredient away.
   */
  function shoppingAdvice(
    drinks,
    inventory,
    { ignoreGarnishes = true, extra = {}, limit = 8 } = {},
  ) {
    const oneAway = [];
    const twoAway = [];
    for (const drink of drinks) {
      const { missing } = availability(drink, inventory, ignoreGarnishes, extra);
      const keys = [...new Set(missing.map(canonical))];
      if (keys.length === 1) oneAway.push({ drink, need: keys[0] });
      else if (keys.length === 2) twoAway.push({ drink, need: keys.sort() });
    }
    const candidates = new Set([...oneAway.map((x) => x.need), ...twoAway.flatMap((x) => x.need)]);
    const singles = [...candidates]
      .map((key) => ({
        key,
        unlocks: oneAway.filter((x) => matches(key, x.need, extra)).map((x) => x.drink),
        closer: twoAway.filter((x) => x.need.some((n) => matches(key, n, extra))).length,
      }))
      .filter((x) => x.unlocks.length)
      .sort(
        (a, b) =>
          b.unlocks.length - a.unlocks.length || b.closer - a.closer || a.key.localeCompare(b.key),
      )
      .slice(0, limit);
    const pairMap = new Map();
    for (const { drink, need } of twoAway) {
      const id = need.join('\u0000');
      if (!pairMap.has(id)) pairMap.set(id, { keys: need, unlocks: [] });
      pairMap.get(id).unlocks.push(drink);
    }
    const pairs = [...pairMap.values()]
      .filter((p) => p.unlocks.length > 1)
      .sort((a, b) => b.unlocks.length - a.unlocks.length || a.keys[0].localeCompare(b.keys[0]))
      .slice(0, Math.ceil(limit / 2));
    return { singles, pairs };
  }
  const api = {
    shoppingAdvice,
    canonical,
    matches,
    assumed,
    optional,
    availability,
    label,
    steps,
    categories,
    category,
  };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Bar = api;
})(globalThis);
