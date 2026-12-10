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
  const api = {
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
