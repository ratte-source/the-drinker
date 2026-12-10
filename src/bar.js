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
  function matches(have, need) {
    have = canonical(have);
    need = canonical(need);
    return have === need || (parents[have] || []).includes(need);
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
  function availability(drink, inventory, ignoreGarnishes = true) {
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
      const found = items.find((x) => matches(x, i[0]));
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
  const api = { canonical, matches, assumed, optional, availability, label, steps };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Bar = api;
})(globalThis);
