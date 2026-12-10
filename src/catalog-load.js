/* Loading the recipe collection from the desktop app and merging it with the starters. */
function applyCatalog(payload) {
  if (!Array.isArray(payload?.drinks)) throw Error('Invalid catalog');
  const imported = payload.drinks.map(Catalog.normalize).filter(Boolean);
  if (!imported.length) throw Error('Empty catalog');
  const key = (name) => name.toLowerCase().replace(/[^a-z0-9]/g, '');
  const byName = new Map(imported.map((d) => [key(d.name), d]));
  const merged = starterDrinks.map((seed) => {
    const match = byName.get(key(seed.name));
    if (!match) return seed;
    byName.delete(key(seed.name));
    return { ...match, id: seed.id };
  });
  catalogDrinks = [...merged, ...byName.values()];
  rebuildDrinks();
  // Leave open recipe drafts and active checklists undisturbed by catalog refresh.
  return imported.length;
}
function resetCatalog() {
  if (!catalogDrinks.some((d) => d.source)) return;
  catalogDrinks = [...starterDrinks];
  rebuildDrinks();
}
let loading = false;

function setCatalogStatus(message, { retry = false, connect = false } = {}) {
  $('#catalog-status').textContent = message;
  $('#retry-catalog').hidden = !retry;
  $('#connect-catalog').hidden = !connect;
}
async function loadCatalog({ force = false } = {}) {
  if (loading) return;
  if (!window.drinker) {
    setCatalogStatus(
      `Open The Drinker from the desktop app to import recipes. Showing the ${starterDrinks.length} starter recipes.`,
    );
    return;
  }
  loading = true;
  setCatalogStatus('Refreshing the collection · TheCocktailDB…');
  try {
    const data = await window.drinker.getCatalog({ force });
    if (data.needsKey) {
      resetCatalog();
      setCatalogStatus(
        `Add your TheCocktailDB API key to import recipes and photos. Showing the ${starterDrinks.length} starter recipes.`,
        { connect: true },
      );
      return;
    }
    if (data.error === 'invalid-key') {
      resetCatalog();
      setCatalogStatus('TheCocktailDB did not accept your API key. Update it to import recipes.', {
        connect: true,
      });
      return;
    }
    if (data.error) throw Error(data.message);
    const count = applyCatalog(data);
    setCatalogStatus(
      `${count} imported recipes · TheCocktailDB${data.stale ? ' · Showing saved recipes; provider unavailable' : data.partial ? ' · Some imports unavailable' : ''}`,
      { retry: Boolean(data.stale || data.partial) },
    );
  } catch {
    setCatalogStatus(
      drinks.some((d) => d.source)
        ? 'Could not refresh. Showing your last downloaded recipes.'
        : `The recipe provider is unavailable. Showing the ${starterDrinks.length} starter recipes.`,
      { retry: true },
    );
  } finally {
    loading = false;
  }
}
