/* Shared recipe normalization; upstream content is treated as plain text. */
(function (root) {
  const clean = (x) => (typeof x === 'string' ? x.trim() : '');
  // Patterns run per ingredient, so names never combine across ingredients. Flavored
  // liqueurs (sloe gin, apricot brandy, ...) do not count as the base spirit.
  const basePatterns = [
    ['Gin', /(?<!sloe )\bgin\b/],
    ['Whiskey', /\bwhiske?y\b|\bbourbon\b|\bscotch\b|\brye\b/],
    ['Tequila', /\btequila\b|\bmezcal\b/],
    ['Rum', /\brum\b/],
    ['Vodka', /\bvodka\b/],
    ['Aperitif', /\baperol\b|\bcampari\b|\bvermouth\b/],
    ['Brandy', /(?<!(apricot|cherry|blackberry|peach|coffee) )\bbrandy\b|\bcognac\b|\barmagnac\b/],
  ];
  function classifyIngredients(ingredients) {
    const names = ingredients.map((i) => String(i[0]).toLowerCase());
    const bases = basePatterns
      .filter(([, pattern]) => names.some((name) => pattern.test(name)))
      .map(([category]) => category);
    return bases.length ? bases : ['Other'];
  }
  const shapeFor = (glass) =>
    /cocktail|martini|coupe/i.test(glass)
      ? 'coupe'
      : /highball|collins|wine/i.test(glass)
        ? 'tall'
        : 'rocks';
  function normalize(r) {
    if (!r || !/^\d+$/.test(clean(r.idDrink)) || !clean(r.strDrink) || !clean(r.strInstructions))
      return null;
    const ingredients = [];
    for (let n = 1; n <= 15; n++) {
      const name = clean(r['strIngredient' + n]);
      if (name) ingredients.push([name, clean(r['strMeasure' + n]), 'source']);
    }
    if (!ingredients.length) return null;
    const bases = classifyIngredients(ingredients);
    const glass = clean(r.strGlass) || 'Glass';
    const steps = clean(r.strInstructions);
    const method = /\bshak(e|en|ing)\b/i.test(steps)
      ? 'Shake'
      : /\bstir/i.test(steps)
        ? 'Stir'
        : 'Prepare';
    let image = '';
    try {
      const u = new URL(r.strDrinkThumb);
      if (
        u.protocol === 'https:' &&
        u.hostname === 'www.thecocktaildb.com' &&
        u.pathname.startsWith('/images/')
      )
        image = u.href;
    } catch {}
    return {
      id: 'tcdb-' + r.idDrink,
      name: clean(r.strDrink),
      base: bases[0] || 'Other',
      bases: bases.length ? bases : ['Other'],
      description: ingredients
        .slice(0, 3)
        .map((i) => i[0])
        .join(' · '),
      method,
      glass,
      steps,
      ingredients,
      image,
      sourceId: r.idDrink,
      source: 'TheCocktailDB',
      shape: shapeFor(glass),
      bg: '#d6dfd2',
      color: '#c6ad78',
      garnish: '#ba8745',
    };
  }
  const fractions = {
    '½': '1/2',
    '¼': '1/4',
    '¾': '3/4',
    '⅓': '1/3',
    '⅔': '2/3',
    '⅛': '1/8',
    '⅜': '3/8',
    '⅝': '5/8',
    '⅞': '7/8',
  };
  const mlPer = {
    oz: 30,
    ounce: 30,
    ounces: 30,
    cl: 10,
    ml: 1,
    cup: 240,
    cups: 240,
    tsp: 5,
    teaspoon: 5,
    teaspoons: 5,
    tbsp: 15,
    tablespoon: 15,
    tablespoons: 15,
  };
  /** Parses a supplied measure like "1 1/2 oz" or "2 dashes". Null when it is descriptive. */
  function parseText(original) {
    const normalized = String(original)
      .replace(/[½¼¾⅓⅔⅛⅜⅝⅞]/g, (c) => ' ' + fractions[c])
      .trim();
    const match = normalized.match(
      /^\s*(\d+\/\d+|\d+(?:\.\d+)?(?:\s+\d+\/\d+)?|\.\d+)\s*(oz|fl\.?\s*oz\.?|ounces?|cl|ml|cups?|tsp|tbsp|teaspoons?|tablespoons?|dashes?|drops?|leaves|pieces?|cubes?|parts?)\s*$/i,
    );
    if (!match) return null;
    const value = match[1]
      .split(/\s+/)
      .reduce(
        (sum, p) =>
          sum + (p.includes('/') ? Number(p.split('/')[0]) / Number(p.split('/')[1]) : Number(p)),
        0,
      );
    if (!Number.isFinite(value)) return null;
    const unit = match[2].toLowerCase();
    return { value, unit: match[2], factor: mlPer[unit] || (/^fl/.test(unit) ? 30 : 0) };
  }
  /**
   * One ingredient's amount for a single serving, for adding up across recipes:
   * { ml } for volumes, { count, unit } for dashes, pieces and the like, or null ("as needed").
   */
  function parseMeasure(i) {
    if (i[2] !== 'source') {
      const n = Number(i[1]);
      if (!Number.isFinite(n) || n <= 0) return null;
      if (!i[2]) return { ml: n * 30 };
      const unit = String(i[2]).toLowerCase();
      if (mlPer[unit]) return { ml: n * mlPer[unit] };
      return { count: n, unit: String(i[2]) };
    }
    // A range ("2-3 oz") counts as its midpoint when adding up.
    const range = String(i[1]).match(/^\s*(\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)\s*(.*)$/i);
    const parsed = range
      ? parseText(`${(Number(range[1]) + Number(range[2])) / 2} ${range[3] || 'pieces'}`)
      : i[1]
        ? parseText(i[1])
        : null;
    if (!parsed || parsed.value <= 0) return null;
    return parsed.factor
      ? { ml: parsed.value * parsed.factor }
      : { count: parsed.value, unit: parsed.unit };
  }
  function measure(i, units, servings = 1) {
    if (i[2] !== 'source')
      return i[2]
        ? `${i[1] * servings} ${i[2]}`
        : units === 'ml'
          ? `${Math.round(i[1] * servings * 30)} ml`
          : `${i[1] * servings} oz`;
    const original = i[1];
    if (!original)
      return servings !== 1 ? 'To taste / as directed (per serving)' : 'To taste / as directed';
    const parsed = parseText(original);
    if (!parsed) return servings !== 1 ? `${original} (per serving)` : original;
    if (!parsed.factor)
      return servings === 1
        ? original
        : `${Math.round(parsed.value * servings * 100) / 100} ${parsed.unit}`;
    const ml = parsed.value * servings * parsed.factor;
    return `${Math.round((units === 'ml' ? ml : ml / 30) * 100) / 100} ${units}`;
  }
  /** "Vodka & Tonic", "Vodka and tonic" and "Vodka Tonic" all become "vodka tonic". */
  const nameKey = (name) =>
    String(name)
      .toLowerCase()
      .replace(/&/g, ' and ')
      .split(/[^a-z0-9]+/)
      .filter((w) => w && !['and', 'the', 'a', 'with', 'n'].includes(w))
      .join(' ');
  /**
   * Imported recipes that repeat another's name. Returns the ids to hide. Drinks in `keep` (ones
   * the user has saved, noted, planned or built on) are never hidden; otherwise the recipe with
   * the most ingredients stays, then the oldest.
   */
  function duplicates(drinks, keep = new Set()) {
    const groups = new Map();
    for (const d of drinks) {
      if (!d.source) continue;
      const key = nameKey(d.name);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(d);
    }
    const hidden = new Set();
    for (const group of groups.values()) {
      if (group.length < 2) continue;
      const ranked = [...group].sort(
        (a, b) =>
          Number(keep.has(b.id)) - Number(keep.has(a.id)) ||
          b.ingredients.length - a.ingredients.length ||
          Number(a.sourceId) - Number(b.sourceId),
      );
      for (const d of ranked.slice(1)) if (!keep.has(d.id)) hidden.add(d.id);
    }
    return hidden;
  }
  const api = {
    normalize,
    measure,
    parseMeasure,
    classifyIngredients,
    shapeFor,
    nameKey,
    duplicates,
  };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Catalog = api;
})(globalThis);
