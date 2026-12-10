/* Tasting log: what you made, when, and how you liked it; plus suggestions from your ratings. */
(function (root) {
  const Bar = root.Bar ?? (typeof require === 'function' ? require('./bar.js') : null);

  const MAX_ENTRIES = 5000;
  const text = (value, max) =>
    typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';

  /** Validates stored log entries, newest first. */
  function sanitize(raw) {
    const seen = new Set();
    const list = [];
    for (const e of Array.isArray(raw) ? raw : []) {
      if (!e || typeof e !== 'object') continue;
      if (typeof e.id !== 'string' || !/^[a-z0-9-]{1,64}$/i.test(e.id) || seen.has(e.id)) continue;
      if (typeof e.drinkId !== 'string' || !e.drinkId || e.drinkId.length > 120) continue;
      const date = Date.parse(e.date);
      if (!Number.isFinite(date)) continue;
      const rating = Number(e.rating);
      seen.add(e.id);
      list.push({
        id: e.id,
        drinkId: e.drinkId,
        name: text(e.name, 80) || 'A drink',
        version: text(e.version, 80),
        date: new Date(date).toISOString(),
        rating: Number.isInteger(rating) && rating >= 1 && rating <= 5 ? rating : null,
        note: text(e.note, 500),
      });
    }
    return list.sort((a, b) => b.date.localeCompare(a.date)).slice(0, MAX_ENTRIES);
  }

  /** Per drink: { count, last, rating } where rating is the average of rated entries. */
  function stats(log) {
    const out = new Map();
    for (const e of log) {
      const s = out.get(e.drinkId) ?? { count: 0, last: null, ratings: [] };
      s.count++;
      if (!s.last || e.date > s.last) s.last = e.date;
      if (e.rating) s.ratings.push(e.rating);
      out.set(e.drinkId, s);
    }
    for (const s of out.values()) {
      s.rating = s.ratings.length
        ? Math.round((s.ratings.reduce((a, b) => a + b, 0) / s.ratings.length) * 10) / 10
        : null;
      delete s.ratings;
    }
    return out;
  }

  // What a drink is like, for matching tastes: its spirits, method and main ingredients.
  function traits(drink) {
    const ingredients = drink.ingredients
      .filter((i) => !Bar.assumed(i[0]) && !Bar.optional(i))
      .map((i) => 'ingredient:' + Bar.canonical(i[0]));
    return [
      ...(drink.bases || [drink.base]).filter((b) => b && b !== 'Other').map((b) => 'base:' + b),
      'method:' + drink.method,
      ...ingredients,
    ];
  }

  /**
   * Drinks you haven't made, ranked by how much they share with drinks you rated 4–5 (and how
   * little with drinks rated 1–2). Each suggestion says which liked drink it's closest to.
   */
  function suggestions(drinks, log, limit = 6) {
    const s = stats(log);
    const rated = drinks.filter((d) => s.get(d.id)?.rating);
    if (!rated.length) return [];
    const weights = new Map();
    for (const d of rated) {
      const w = s.get(d.id).rating - 3; // 5 → +2, 1 → -2, 3 → 0.
      if (!w) continue;
      for (const t of traits(d)) weights.set(t, (weights.get(t) ?? 0) + w);
    }
    const liked = rated.filter((d) => s.get(d.id).rating >= 4);
    return drinks
      .filter((d) => !s.has(d.id))
      .map((d) => {
        const t = traits(d);
        const score = t.reduce((sum, x) => sum + (weights.get(x) ?? 0), 0) / Math.sqrt(t.length);
        let because = null;
        let best = 0;
        for (const l of liked) {
          const shared = traits(l).filter((x) => t.includes(x)).length;
          if (shared > best) [best, because] = [shared, l];
        }
        return { drink: d, score, because };
      })
      .filter((x) => x.score > 0 && x.because)
      .sort((a, b) => b.score - a.score || a.drink.name.localeCompare(b.drink.name))
      .slice(0, limit);
  }

  const api = { sanitize, stats, suggestions, traits, MAX_ENTRIES };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Journal = api;
})(globalThis);
