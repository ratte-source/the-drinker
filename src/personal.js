/* Browser-local notebook model. Original recipes are never mutated. */
(function (root) {
  const catalog = typeof module !== 'undefined' ? require('./catalog.js') : root.Catalog;
  const text = (x, max) => (typeof x === 'string' ? x.trim().slice(0, max) : '');
  function validateVersion(input) {
    const title = text(input.title, 80),
      steps = text(input.steps, 10000),
      glass = text(input.glass, 100),
      method = text(input.method, 40);
    if (!title) throw Error('Give this version a name.');
    if (!steps) throw Error('Add preparation instructions.');
    if (
      !Array.isArray(input.ingredients) ||
      !input.ingredients.length ||
      input.ingredients.length > 30
    )
      throw Error('Add between 1 and 30 ingredients.');
    const ingredients = input.ingredients.map((i) => {
      const name = text(i[0], 120),
        measure = text(i[1], 120);
      if (!name) throw Error('Every ingredient needs a name. Remove unused rows.');
      return [name, measure, 'source'];
    });
    return {
      id: text(input.id, 100),
      title,
      steps,
      glass: glass || 'Glass',
      method: method || 'Prepare',
      ingredients,
    };
  }
  function empty() {
    return { notes: '', preferred: null, versions: [] };
  }
  function sanitize(value) {
    const result = Object.create(null);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return result;
    for (const [key, raw] of Object.entries(value)) {
      if (!/^[a-z0-9-]+$/i.test(key) || !raw || typeof raw !== 'object') continue;
      const entry = empty();
      entry.notes = typeof raw.notes === 'string' ? raw.notes.slice(0, 10000) : '';
      const ids = new Set();
      for (const v of Array.isArray(raw.versions) ? raw.versions : []) {
        try {
          const valid = validateVersion(v);
          if (!valid.id || ids.has(valid.id) || !/^[-a-z0-9]+$/i.test(valid.id)) continue;
          entry.versions.push(valid);
          ids.add(valid.id);
        } catch {}
      }
      entry.preferred = ids.has(raw.preferred) ? raw.preferred : null;
      result[key] = entry;
    }
    return result;
  }
  function resolve(original, entry, selection) {
    const id = selection === undefined ? entry?.preferred : selection;
    const v = entry?.versions.find((v) => v.id === id);
    return v
      ? {
          ...original,
          ingredients: v.ingredients.map((i) => [...i]),
          steps: v.steps,
          glass: v.glass,
          method: v.method,
          personalVersion: v.title,
          versionId: v.id,
          description: v.ingredients
            .slice(0, 3)
            .map((i) => i[0])
            .join(' · '),
          bases: catalog.classifyIngredients(v.ingredients),
          base: catalog.classifyIngredients(v.ingredients)[0],
        }
      : original;
  }
  function saveVersion(entry, input, preferred) {
    const version = validateVersion(input);
    if (!version.id) throw Error('Version ID is required.');
    const next = { ...entry, versions: [...entry.versions] };
    const index = next.versions.findIndex((v) => v.id === version.id);
    if (index < 0) next.versions.push(version);
    else next.versions[index] = version;
    if (preferred) next.preferred = version.id;
    else if (next.preferred === version.id) next.preferred = null;
    return next;
  }
  function removeVersion(entry, id) {
    return {
      ...entry,
      preferred: entry.preferred === id ? null : entry.preferred,
      versions: entry.versions.filter((v) => v.id !== id),
    };
  }
  const api = { empty, sanitize, validateVersion, resolve, saveVersion, removeVersion };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Personal = api;
})(globalThis);
