/* Shared helpers and app state. Classic scripts share one global scope, so the view scripts
   loaded after this one use these directly. */
const $ = (s) => document.querySelector(s);
const escapeHtml = (x) =>
  String(x ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
function readStore(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function store(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}
const storedSaved = readStore('drinker-saved', []);
let saved = new Set(
  Array.isArray(storedSaved) ? storedSaved.filter((x) => typeof x === 'string') : [],
);
// Catalog drinks (starters or imported) plus the user's own drinks make up `drinks`.
let catalogDrinks = [...starterDrinks],
  customDrinks = Custom.sanitizeDrinks(readStore('drinker-custom-drinks-v1', [])),
  customIngredients = Custom.sanitizeIngredients(readStore('drinker-custom-ingredients-v1', [])),
  barRules = Custom.rulesFor(customIngredients);
let drinks = composeDrinks(),
  base = 'All spirits',
  collectionMode = 'all',
  pantry = new Set(
    (Array.isArray(readStore('drinker-bar', [])) ? readStore('drinker-bar', []) : [])
      .filter((x) => typeof x === 'string')
      .map(Bar.canonical),
  ),
  units = readStore('drinker-units', 'oz') === 'ml' ? 'ml' : 'oz',
  opened = null,
  openedBase = null,
  clearedPantry = null;
let availabilityMode = 'all',
  ignoreGarnishes = readStore('drinker-ignore-garnishes', true) !== false,
  allowSwaps = readStore('drinker-allow-swaps', true) !== false,
  mixing = false,
  mixDrink = null,
  servings = 1,
  mixChecked = new Set(),
  stepChecked = new Set();
let notebook = Personal.sanitize(readStore('drinker-notebook-v1', {})),
  selectedVersion = null,
  editingVersion = null,
  undoVersion = null,
  confirmingDelete = false,
  notebookMessage = '';
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const entryFor = (id) => notebook[id] || Personal.empty();
const availabilityOf = (d) => Bar.availability(d, pantry, ignoreGarnishes, barRules, allowSwaps);
const customItemFor = (key) => customIngredients.find((i) => i.key === key);
const labelFor = (key) => customItemFor(key)?.name ?? Bar.label(key);
const derivedFrom = (id) => customDrinks.filter((c) => c.basedOn === id);
function composeDrinks() {
  return [...catalogDrinks, ...customDrinks.map((c) => Custom.toDrink(c, barRules))].sort((a, b) =>
    a.name.localeCompare(b.name),
  );
}
// Repeated imports ("Vodka Tonic" and "Vodka And Tonic") are hidden unless the user shows them.
let showDuplicates = readStore('drinker-show-duplicates', false) === true,
  sortMode = ['best', 'name', 'rating', 'made'].includes(readStore('drinker-sort', 'best'))
    ? readStore('drinker-sort', 'best')
    : 'best',
  hiddenCount = 0;
/** The drinks shown in lists, counts and suggestions. Hidden duplicates still open from links. */
function visibleDrinks() {
  const keep = new Set([
    ...saved,
    ...Object.keys(notebook),
    ...customDrinks.map((c) => c.basedOn).filter(Boolean),
    ...partyPlan.items.map((i) => i.id),
  ]);
  const hidden = Catalog.duplicates(drinks, keep);
  hiddenCount = hidden.size;
  return showDuplicates ? drinks : drinks.filter((d) => !hidden.has(d.id));
}
// Drinks view paging. The page resets only when what's being listed changes.
const PAGE_SIZES = ['20', '50', '100', 'all'];
let perPage = PAGE_SIZES.includes(String(readStore('drinker-per-page', '20')))
    ? String(readStore('drinker-per-page', '20'))
    : '20',
  page = 1,
  listingKey = '',
  lastResults = [];
const startsWithDigit = (name) => /^\d/.test(name);
/** Sorts drinks (already resolved to their preferred versions) for the Drinks view. */
function sortDrinks(list) {
  const byName = (a, b) =>
    Number(startsWithDigit(a.name)) - Number(startsWithDigit(b.name)) ||
    a.name.localeCompare(b.name);
  if (sortMode === 'rating' || sortMode === 'made') {
    const value = (d) =>
      sortMode === 'rating' ? (statsFor(d.id)?.rating ?? 0) : (statsFor(d.id)?.count ?? 0);
    return [...list].sort((a, b) => value(b) - value(a) || byName(a, b));
  }
  if (sortMode === 'best' && pantry.size) {
    const missing = new Map(list.map((d) => [d.id, availabilityOf(d).missing.length]));
    return [...list].sort((a, b) => missing.get(a.id) - missing.get(b.id) || byName(a, b));
  }
  return [...list].sort(byName);
}
function rebuildDrinks() {
  drinks = composeDrinks();
  rebuildControls();
  render();
}
function commitList(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
    return true;
  } catch {
    showToast('Could not save: local storage is unavailable or full.');
    return false;
  }
}
const preferredDrink = (d) => Personal.resolve(d, entryFor(d.id));
// The open recipe keeps its last-known source even if a catalog refresh drops it.
const openedOriginal = () => drinks.find((d) => d.id === opened) ?? openedBase;
const currentDrink = () => Personal.resolve(openedOriginal(), entryFor(opened), selectedVersion);
$('#ignore-garnishes').checked = ignoreGarnishes;
$('#allow-swaps').checked = allowSwaps;
$('#units').value = units;
function rebuildControls() {
  const bases = [...new Set(drinks.flatMap((d) => d.bases || [d.base]))].sort();
  if (!bases.includes(base)) base = 'All spirits';
  $('#filters').innerHTML = ['All spirits', ...bases]
    .map((x) => `<button data-base="${escapeHtml(x)}">${escapeHtml(x)}</button>`)
    .join('');
  renderBar();
}

function commitNotebook(next) {
  try {
    localStorage.setItem('drinker-notebook-v1', JSON.stringify(next));
    notebook = next;
    return true;
  } catch {
    notebookMessage =
      'Could not save: local storage is unavailable or full. Keep this view open and try again.';
    return false;
  }
}
function refreshPersonal() {
  rebuildControls();
  render();
  recipeContent();
}

let toastTimeout;
function showToast(message) {
  $('#toast').textContent = message;
  $('#toast').classList.add('visible');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => $('#toast').classList.remove('visible'), 3200);
}
