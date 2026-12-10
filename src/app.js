const starterDrinks = [
  [
    'old-fashioned',
    'Old Fashioned',
    'Whiskey',
    'Spirit-forward, gently sweet, and timeless.',
    'Build',
    'Rocks',
    'Stir gently with ice, then express an orange peel over the glass.',
    [
      ['Bourbon', 2],
      ['Simple syrup', 0.25],
      ['Angostura bitters', 2, 'dashes'],
      ['Orange peel', 1, 'piece'],
    ],
    '#d9bda0',
    '#a35b24',
    '#db8c34',
    'rocks',
  ],
  [
    'margarita',
    'Margarita',
    'Tequila',
    'A bright meeting of agave, lime, and orange.',
    'Shake',
    'Coupe',
    'Shake liquid ingredients with ice. Strain into a chilled glass; salt the rim if desired.',
    [
      ['Tequila', 2],
      ['Lime juice', 1],
      ['Triple sec', 1],
    ],
    '#d9dfbe',
    '#c5cb79',
    '#77a34e',
    'coupe',
  ],
  [
    'negroni',
    'Negroni',
    'Gin',
    'Bitter, botanical, and perfectly at home before dinner.',
    'Stir',
    'Rocks',
    'Stir liquid ingredients with ice. Strain over fresh ice and garnish with orange peel.',
    [
      ['Gin', 1],
      ['Campari', 1],
      ['Sweet vermouth', 1],
      ['Orange peel', 1, 'piece'],
    ],
    '#d9b6a3',
    '#a43b24',
    '#e29235',
    'rocks',
  ],
  [
    'daiquiri',
    'Daiquiri',
    'Rum',
    'Three ingredients. A beautifully crisp balance.',
    'Shake',
    'Coupe',
    'Shake all ingredients with ice. Double strain into a chilled coupe.',
    [
      ['White rum', 2],
      ['Lime juice', 1],
      ['Simple syrup', 0.75],
    ],
    '#d6dfd2',
    '#d6dba8',
    '#7b9c54',
    'coupe',
  ],
  [
    'espresso-martini',
    'Espresso Martini',
    'Vodka',
    'Rich coffee, a silky head, and a little after-dark energy.',
    'Shake',
    'Coupe',
    'Shake all ingredients vigorously with ice. Double strain into a chilled coupe.',
    [
      ['Vodka', 2],
      ['Coffee liqueur', 0.5],
      ['Espresso', 1],
      ['Simple syrup', 0.25],
    ],
    '#c9b8a6',
    '#65412c',
    '#664635',
    'coupe',
  ],
  [
    'whiskey-sour',
    'Whiskey Sour',
    'Whiskey',
    'Round whiskey and fresh citrus, in easy harmony.',
    'Shake',
    'Rocks',
    'Shake all ingredients with ice. Strain over fresh ice. This version omits egg white.',
    [
      ['Bourbon', 2],
      ['Lemon juice', 0.75],
      ['Simple syrup', 0.75],
    ],
    '#e6d4aa',
    '#d3a94f',
    '#d5ab3f',
    'rocks',
  ],
  [
    'mojito',
    'Mojito',
    'Rum',
    'Cool mint, fresh lime, and a sparkling finish.',
    'Build',
    'Highball',
    'Gently press mint with syrup and lime juice. Add rum and ice, top with soda, and stir gently.',
    [
      ['White rum', 2],
      ['Lime juice', 0.75],
      ['Simple syrup', 0.75],
      ['Mint', 8, 'leaves'],
      ['Soda water', 2],
    ],
    '#cdd8b8',
    '#c4d9a2',
    '#5b8a48',
    'tall',
  ],
  [
    'martini',
    'Dry Martini',
    'Gin',
    'Clean, aromatic, and unapologetically classic.',
    'Stir',
    'Coupe',
    'Stir liquid ingredients with ice until cold. Strain into a chilled glass and express lemon peel over the surface.',
    [
      ['Gin', 2.5],
      ['Dry vermouth', 0.5],
      ['Lemon peel', 1, 'piece'],
    ],
    '#d0d9d6',
    '#d9dfca',
    '#d3b44d',
    'coupe',
  ],
  [
    'paloma',
    'Paloma',
    'Tequila',
    'Grapefruit and agave with a refreshing sparkle.',
    'Build',
    'Highball',
    'Add tequila and lime to an ice-filled glass. Top with grapefruit soda and stir gently.',
    [
      ['Tequila', 2],
      ['Lime juice', 0.5],
      ['Grapefruit soda', 4],
    ],
    '#dfc8be',
    '#dcab96',
    '#78a15b',
    'tall',
  ],
  [
    'moscow-mule',
    'Moscow Mule',
    'Vodka',
    'Zesty ginger, lime, and an easy-going kick.',
    'Build',
    'Highball',
    'Build over ice, top with ginger beer, and stir gently.',
    [
      ['Vodka', 2],
      ['Lime juice', 0.5],
      ['Ginger beer', 4],
    ],
    '#d9c4a8',
    '#d3b26e',
    '#83a053',
    'tall',
  ],
  [
    'aperol-spritz',
    'Aperol Spritz',
    'Aperitif',
    'Bittersweet orange and bubbles for a slow afternoon.',
    'Build',
    'Wine glass',
    'Pour prosecco, Aperol, and soda over ice. Stir gently and add an orange slice.',
    [
      ['Prosecco', 3],
      ['Aperol', 2],
      ['Soda water', 1],
      ['Orange slice', 1, 'piece'],
    ],
    '#e1c2a5',
    '#df7939',
    '#dd943d',
    'tall',
  ],
  [
    'bee-knees',
    'Bee’s Knees',
    'Gin',
    'Floral honey softens a sunny squeeze of lemon.',
    'Shake',
    'Coupe',
    'Shake all ingredients with ice. Double strain into a chilled coupe. Honey syrup is equal parts honey and warm water, mixed and cooled.',
    [
      ['Gin', 2],
      ['Lemon juice', 0.75],
      ['Honey syrup', 0.75],
    ],
    '#dfd9b9',
    '#d3bf6c',
    '#dcb346',
    'coupe',
  ],
].map(
  ([
    id,
    name,
    base,
    description,
    method,
    glass,
    steps,
    ingredients,
    bg,
    color,
    garnish,
    shape,
  ]) => ({
    id,
    name,
    base,
    description,
    method,
    glass,
    steps,
    ingredients,
    bg,
    color,
    garnish,
    shape,
  }),
);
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
const availabilityOf = (d) => Bar.availability(d, pantry, ignoreGarnishes, barRules);
const customItemFor = (key) => customIngredients.find((i) => i.key === key);
const labelFor = (key) => customItemFor(key)?.name ?? Bar.label(key);
const derivedFrom = (id) => customDrinks.filter((c) => c.basedOn === id);
function composeDrinks() {
  return [...catalogDrinks, ...customDrinks.map((c) => Custom.toDrink(c, barRules))].sort((a, b) =>
    a.name.localeCompare(b.name),
  );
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
$('#units').value = units;
function rebuildControls() {
  const bases = [...new Set(drinks.flatMap((d) => d.bases || [d.base]))].sort();
  if (!bases.includes(base)) base = 'All spirits';
  $('#filters').innerHTML = ['All spirits', ...bases]
    .map((x) => `<button data-base="${escapeHtml(x)}">${escapeHtml(x)}</button>`)
    .join('');
  renderBar();
}

function art(d, detail = false) {
  return `<div class="drink-art ${d.shape}${detail ? ' detail-art' : ''}" style="--bg:${d.bg};--drink:${d.color};--garnish:${d.garnish}"><div class="mini-glass" aria-hidden="true"></div>${d.image && d.sourceId ? `<img src="photos/${escapeHtml(d.sourceId)}.jpg" alt="${escapeHtml(d.name)}" loading="${detail ? 'eager' : 'lazy'}" decoding="async">` : ''}</div>`;
}
function watchImages(root) {
  root
    .querySelectorAll('img')
    .forEach((img) => img.addEventListener('error', () => img.remove(), { once: true }));
}
function render() {
  const query = $('#search').value.trim().toLowerCase();
  const list = drinks
    .map(preferredDrink)
    .filter(
      (d) =>
        (base === 'All spirits' || (d.bases || [d.base]).includes(base)) &&
        (collectionMode === 'all' || (collectionMode === 'saved' ? saved.has(d.id) : d.custom)) &&
        (!query ||
          [d.name, ...(d.bases || [d.base]), ...d.ingredients.map((i) => i[0])]
            .join(' ')
            .toLowerCase()
            .includes(query)) &&
        (availabilityMode === 'all' ||
          (availabilityMode === 'ready'
            ? availabilityOf(d).ready
            : availabilityOf(d).missing.length === 1)),
    );
  $('#count').textContent = list.length;
  // Count only saved drinks in the current catalog; IDs are kept in case a drink returns.
  $('#saved-count').textContent = drinks.filter((d) => saved.has(d.id)).length;
  $('#mine-count').textContent = customDrinks.length;
  $('#empty').hidden = !!list.length;
  for (const [id, active] of [
    ['all', collectionMode === 'all'],
    ['favorites', collectionMode === 'saved'],
    ['mine', collectionMode === 'mine'],
  ]) {
    $('#' + id).classList.toggle('active', active);
    $('#' + id).setAttribute('aria-pressed', active);
  }
  document.querySelectorAll('[data-base]').forEach((b) => {
    b.classList.toggle('active', b.dataset.base === base);
    b.setAttribute('aria-pressed', b.dataset.base === base);
  });
  $('#result-label').textContent =
    `${list.length} ${list.length === 1 ? 'drink' : 'drinks'} · ${availabilityMode === 'ready' ? 'Ready from your bar' : availabilityMode === 'one' ? 'One ingredient away' : 'Explore the collection'}`;
  $('#cards').innerHTML = list.map(cardHtml).join('');
  watchImages($('#cards'));
  renderCreations();
  updateTabCounts();
  renderParty();
}
function cardHtml(d) {
  return `<article class="card"><button class="card-open" data-open="${d.id}" aria-label="View ${escapeHtml(d.name)} recipe">${art(d)}<div class="card-body"><span class="card-meta">${escapeHtml(d.base)} / ${escapeHtml(d.method)}</span><h3>${escapeHtml(d.name)}</h3><p>${escapeHtml(d.description)}</p>${cardBadges(d)}${availabilityBadge(d)}<div class="card-bottom"><span>${d.ingredients.length} ingredients · ${escapeHtml(d.glass)}</span><span>Explore recipe ↗</span></div></div></button><button class="save" data-save="${d.id}" aria-label="${saved.has(d.id) ? 'Unsave' : 'Save'} ${escapeHtml(d.name)}" aria-pressed="${saved.has(d.id)}">${saved.has(d.id) ? '♥' : '♡'}</button></article>`;
}
// Badges tie originals and creations together: your versions, your drinks based on this one.
function cardBadges(d) {
  const badges = [];
  if (d.custom) badges.push('<div class="version-badge mine">◆ Your drink</div>');
  if (d.personalVersion)
    badges.push(`<div class="version-badge">★ ${escapeHtml(d.personalVersion)}</div>`);
  const derived = d.custom ? 0 : derivedFrom(d.id).length;
  if (derived)
    badges.push(
      `<div class="version-badge mine">◆ ${plural(derived, 'drink')} of yours based on this</div>`,
    );
  if (!badges.length && entryFor(d.id).notes)
    badges.push('<div class="version-badge">✎ Personal notes</div>');
  return badges.join('');
}
function recipeContent() {
  if (mixing) {
    renderMix();
    return;
  }
  if (editingVersion) {
    renderVersionEditor();
    return;
  }
  const d = currentDrink();
  if (!d) return;
  $('#recipe-content').innerHTML =
    `${art(d, true)}<p class="eyebrow">${escapeHtml(d.base)} / ${escapeHtml(d.method)} / ${escapeHtml(d.glass)}</p><h2 id="recipe-title">${escapeHtml(d.name)}</h2><p>${escapeHtml(d.description)}</p>${d.custom ? customControls(d) : versionControls(d)}${recipeAvailability(d)}<div class="recipe-actions"><button class="primary-button" id="start-mixing">Let’s make it ↗</button>${partyButton(opened)}</div><h3>Ingredients <small id="serving-summary">(${servings} ${servings === 1 ? 'serving' : 'servings'})</small></h3>${scalingControls('recipe')}<p class="scaling-note">${scalingNote()}</p><ul id="recipe-amounts">${d.ingredients.map((i) => `<li><strong>${escapeHtml(scaledAmount(i))}</strong> ${escapeHtml(i[0])}</li>`).join('')}</ul><h3>Make it</h3><p class="instructions">${escapeHtml(d.steps)}</p><p class="recipe-note">${d.source ? `${d.personalVersion ? 'Original recipe and photo' : 'Recipe and photo'}: <a href="https://www.thecocktaildb.com/drink/${d.sourceId}" target="_blank" rel="noopener noreferrer">TheCocktailDB ↗</a>.` : d.custom ? 'Your own recipe.' : 'Built-in starter recipe.'} Measures use 1 oz ≈ 30 ml. Other measures are shown as supplied.</p>`;
  $('#recipe-content').insertAdjacentHTML('beforeend', notebookPanel());
  watchImages($('#recipe-content'));
}
$('#recipe').setAttribute('aria-labelledby', 'recipe-title');
function openRecipe(id, version) {
  servings = 1;
  selectedVersion = entryFor(id).versions.some((v) => v.id === version)
    ? version
    : entryFor(id).preferred;
  confirmingDelete = false;
  editingVersion = null;
  undoVersion = null;
  notebookMessage = '';
  mixing = false;
  $('#recipe').classList.remove('mixing');
  opened = id;
  openedBase = drinks.find((d) => d.id === id) ?? null;
  recipeContent();
  $('#recipe-content h2').id = 'recipe-title';
  if (!$('#recipe').open) $('#recipe').showModal();
  $('#recipe').scrollTop = 0;
}
// Cards and creation rows live in several views; one listener handles them all.
$('main').addEventListener('click', (e) => {
  const open = e.target.closest('[data-open]'),
    save = e.target.closest('[data-save]');
  if (open) openRecipe(open.dataset.open, open.dataset.version);
  if (save) {
    const id = save.dataset.save;
    saved.has(id) ? saved.delete(id) : saved.add(id);
    store('drinker-saved', [...saved]);
    render();
    document.querySelector(`[data-save="${id}"]`)?.focus();
  }
});
$('#filters').addEventListener('click', (e) => {
  if (e.target.dataset.base) {
    base = e.target.dataset.base;
    render();
  }
});
$('#search').addEventListener('input', render);
for (const [id, mode] of [
  ['all', 'all'],
  ['favorites', 'saved'],
  ['mine', 'mine'],
])
  $('#' + id).onclick = () => {
    collectionMode = mode;
    render();
  };
$('#units').onchange = (e) => {
  units = e.target.value;
  store('drinker-units', units);
  if ($('#recipe').open) {
    recipeContent();
    $('#recipe-content h2').id = 'recipe-title';
  }
};
$('#reset').onclick = () => {
  base = 'All spirits';
  collectionMode = 'all';
  $('#search').value = '';
  availabilityMode = 'all';
  $('#availability').value = 'all';
  render();
};
function requestRecipeClose() {
  if (editingVersion) {
    $('#version-status').textContent = 'Save your changes or cancel before closing.';
    $('#cancel-version').focus();
    return;
  }
  $('#recipe').close();
}
$('#recipe').addEventListener('cancel', (e) => {
  if (editingVersion) {
    e.preventDefault();
    requestRecipeClose();
  }
});
$('#close').onclick = requestRecipeClose;
$('#recipe').addEventListener('click', (e) => {
  if (e.target === $('#recipe')) {
    const r = e.target.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      requestRecipeClose();
  }
});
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
function versionControls(d) {
  const e = entryFor(opened);
  return `<section class="version-controls"><label>Recipe version<select id="recipe-version"><option value="">Original recipe${!e.preferred ? ' · Default' : ''}</option>${e.versions.map((v) => `<option value="${escapeHtml(v.id)}" ${v.id === selectedVersion ? 'selected' : ''}>${escapeHtml(v.title)}${e.preferred === v.id ? ' · Preferred' : ''}</option>`).join('')}</select></label><p>${d.personalVersion ? `Your version: ${escapeHtml(d.personalVersion)}. The original recipe remains available.` : 'Viewing the original recipe.'}</p>${derivedLinks(opened)}<div class="notebook-actions"><button id="create-version">Make it my own</button><button id="new-from-this">Start a new drink from this</button>${d.personalVersion ? '<button id="edit-version">Edit this version</button><button id="delete-version">Delete version</button>' : ''}${selectedVersion !== e.preferred ? `<button id="prefer-version">${selectedVersion ? 'Make preferred' : 'Use original by default'}</button>` : ''}</div><p class="notebook-status" role="status">${escapeHtml(notebookMessage)}</p>${undoVersion ? '<button id="undo-version">Undo deletion</button>' : ''}</section>`;
}
function derivedLinks(id) {
  const derived = derivedFrom(id);
  return derived.length
    ? `<p class="creation-links">Your drinks based on this: ${derived.map((c) => `<button class="link-button" data-open="${escapeHtml(c.id)}">${escapeHtml(c.name)} ↗</button>`).join(', ')}</p>`
    : '';
}
function customControls(d) {
  const original = d.basedOn ? drinks.find((x) => x.id === d.basedOn) : null;
  const confirm = confirmingDelete
    ? `<div class="confirm-delete" role="alert"><p>Delete “${escapeHtml(d.name)}”? Its notes go too. This can't be undone.</p><div class="notebook-actions"><button id="confirm-delete-drink" class="danger-button">Delete drink</button><button id="keep-drink">Keep it</button></div></div>`
    : '';
  return `<section class="version-controls"><p>${original ? `Your drink, based on <button class="link-button" data-open="${escapeHtml(original.id)}">${escapeHtml(original.name)} ↗</button>.` : 'Your drink, made from scratch.'}</p><div class="notebook-actions"><button id="edit-drink">Edit drink</button><button id="new-from-this">Duplicate as new drink</button><button id="delete-drink">Delete drink</button></div>${confirm}<p class="notebook-status" role="status">${escapeHtml(notebookMessage)}</p></section>`;
}
function notebookPanel() {
  return `<section class="notebook-panel" aria-labelledby="notebook-title"><p class="eyebrow">YOUR FLAVOR NOTES</p><h3 id="notebook-title">Personal notes</h3><label for="personal-notes">Tasting notes, favorite bottles, or what to try next</label><textarea id="personal-notes" maxlength="10000" rows="4" placeholder="A little less sweetness next time…">${escapeHtml(entryFor(opened).notes)}</textarea><p id="notes-status" role="status">Saved automatically on this computer. Notes apply to all versions of this drink.</p></section>`;
}
function startVersionEditor(existing) {
  const d = currentDrink();
  const v = existing ? entryFor(opened).versions.find((v) => v.id === selectedVersion) : null;
  editingVersion = v
    ? structuredClone(v)
    : {
        id: crypto.randomUUID(),
        title: 'My ' + d.name,
        glass: d.glass,
        method: d.method,
        steps: d.steps,
        ingredients: d.ingredients.map((i) => [
          i[0],
          i[2] === 'source' ? i[1] : Catalog.measure(i, 'oz'),
          'source',
        ]),
      };
  editingVersion.isNew = !v;
  notebookMessage = '';
  renderVersionEditor();
  $('#version-name').focus();
}
const draftIngredients = (d) =>
  d.ingredients.map((i) => [i[0], i[2] === 'source' ? i[1] : Catalog.measure(i, 'oz'), 'source']);
// Opens the editor for one of the user's own drinks: new and blank, new from a recipe, or existing.
function startDrinkEditor(mode) {
  const d = mode === 'from' ? currentDrink() : null;
  const existing = mode === 'edit' ? customDrinks.find((c) => c.id === opened) : null;
  editingVersion = existing
    ? { ...structuredClone(existing), title: existing.name }
    : {
        id: Custom.newDrinkId(),
        title: d ? 'My ' + d.name.replace(/^My /, '') : '',
        description: '',
        glass: d?.glass ?? '',
        method: d?.method ?? '',
        steps: d?.steps ?? '',
        ingredients: d ? draftIngredients(d) : [['', '', 'source']],
        basedOn: d ? (d.custom ? d.basedOn : d.id) : null,
      };
  editingVersion.kind = 'drink';
  editingVersion.isNew = !existing;
  editingVersion.returnTo = opened;
  notebookMessage = '';
  renderVersionEditor();
  $('#version-name').focus();
}
function newDrink() {
  servings = 1;
  selectedVersion = null;
  undoVersion = null;
  confirmingDelete = false;
  mixing = false;
  $('#recipe').classList.remove('mixing');
  opened = null;
  openedBase = null;
  startDrinkEditor('new');
  if (!$('#recipe').open) $('#recipe').showModal();
  $('#version-name').focus();
}
function saveCustomDrink(draft) {
  const existing = customDrinks.find((c) => c.id === draft.id);
  const drink = Custom.validateDrink({
    ...draft,
    name: draft.title,
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  });
  const next = existing
    ? customDrinks.map((c) => (c.id === drink.id ? drink : c))
    : [...customDrinks, drink];
  if (next.length > Custom.MAX_DRINKS) throw Error('You have reached the limit of saved drinks.');
  if (!commitList('drinker-custom-drinks-v1', next))
    throw Error('Could not save: local storage is unavailable or full.');
  customDrinks = next;
  return drink;
}
function deleteCustomDrink(id) {
  const next = customDrinks.filter((c) => c.id !== id);
  if (!commitList('drinker-custom-drinks-v1', next)) return false;
  customDrinks = next;
  const { [id]: _removed, ...rest } = notebook;
  commitNotebook(rest);
  if (saved.delete(id)) store('drinker-saved', [...saved]);
  return true;
}
function readVersionDraft() {
  editingVersion = {
    ...editingVersion,
    title: $('#version-name').value,
    description: $('#version-description')?.value ?? editingVersion.description,
    glass: $('#version-glass').value,
    method: $('#version-method').value,
    steps: $('#version-steps').value,
    preferred: $('#version-preferred')?.checked ?? false,
    ingredients: [...document.querySelectorAll('.version-ingredient')].map((row) => [
      row.querySelector('[data-name]').value,
      row.querySelector('[data-measure]').value,
      'source',
    ]),
  };
}
function renderVersionEditor() {
  const v = editingVersion;
  const isDrink = v.kind === 'drink';
  const preferred = v.preferred ?? (v.isNew || entryFor(opened).preferred === v.id);
  const basis = isDrink && v.basedOn ? drinks.find((d) => d.id === v.basedOn) : null;
  const heading = isDrink
    ? v.isNew
      ? 'Create a drink'
      : 'Edit your drink'
    : v.isNew
      ? 'Create a recipe version'
      : 'Edit your recipe version';
  const intro = isDrink
    ? `${basis ? `Starting from ${escapeHtml(basis.name)}, which stays unchanged.` : 'Build it from scratch.'} It appears in Drinks and My creations. Save your changes before closing.`
    : `Based on ${escapeHtml(openedOriginal().name)}. The original stays unchanged. Save your changes before closing.`;
  $('#recipe-content').innerHTML =
    `<p class="eyebrow">${isDrink ? 'MY CREATIONS' : 'MAKE IT YOUR OWN'}</p><h2 id="recipe-title">${heading}</h2><p>${intro}</p><form id="version-form"><label>${isDrink ? 'Drink name' : 'Version name'}<input id="version-name" maxlength="80" required value="${escapeHtml(v.title)}"></label>${isDrink ? `<label>Short description <small>Optional</small><input id="version-description" maxlength="200" value="${escapeHtml(v.description ?? '')}" placeholder="Bright, bitter, and a little smoky"></label>` : ''}<div class="version-fields"><label>Glassware<input id="version-glass" maxlength="100" value="${escapeHtml(v.glass)}"></label><label>Method<input id="version-method" maxlength="40" value="${escapeHtml(v.method)}"></label></div><h3>Ingredients <small>For one serving</small></h3><p class="editor-help">Use amounts such as “1.5 oz”, “15 ml”, or “2 dashes”. Descriptive amounts are also supported.</p><div id="version-ingredients">${v.ingredients.map((i, n) => `<div class="version-ingredient"><label>Ingredient ${n + 1}<input data-name maxlength="120" required value="${escapeHtml(i[0])}"></label><label>Amount<input data-measure maxlength="120" value="${escapeHtml(i[1])}" placeholder="e.g. 1 oz"></label><button type="button" data-remove-row="${n}" aria-label="Remove ingredient ${n + 1}">×</button></div>`).join('')}</div><button type="button" id="add-version-ingredient" ${v.ingredients.length >= 30 ? 'disabled' : ''}>＋ Add ingredient</button><label class="instructions-label">Preparation instructions<textarea id="version-steps" rows="5" maxlength="10000" required>${escapeHtml(v.steps)}</textarea></label>${isDrink ? '' : `<label class="preferred-check"><input type="checkbox" id="version-preferred" ${preferred ? 'checked' : ''}> Use this as my preferred recipe</label>`}<p class="notebook-status" id="version-status" role="status">${escapeHtml(notebookMessage)}</p><div class="notebook-actions"><button class="primary-button" type="submit">${isDrink ? 'Save drink' : 'Save version'}</button><button type="button" id="cancel-version">Cancel changes</button></div></form>`;
}
function initializeNotebook() {
  $('#recipe-content').addEventListener('input', (e) => {
    if (e.target.id === 'personal-notes') {
      const next = { ...notebook, [opened]: { ...entryFor(opened), notes: e.target.value } };
      const ok = commitNotebook(next);
      $('#notes-status').textContent = ok ? 'Saved on this computer.' : notebookMessage;
    }
  });
  $('#recipe-content').addEventListener('change', (e) => {
    if (e.target.id === 'personal-notes') render();
    if (e.target.id === 'recipe-version') {
      selectedVersion = e.target.value || null;
      notebookMessage = '';
      recipeContent();
      $('#recipe-version').focus();
    }
  });
  $('#recipe-content').addEventListener('submit', (e) => {
    if (e.target.id !== 'version-form') return;
    e.preventDefault();
    readVersionDraft();
    if (editingVersion.kind === 'drink') {
      try {
        const drink = saveCustomDrink(editingVersion);
        editingVersion = null;
        opened = drink.id;
        openedBase = null;
        selectedVersion = null;
        notebookMessage = 'Drink saved.';
        rebuildDrinks();
        recipeContent();
        $('#edit-drink').focus();
      } catch (error) {
        $('#version-status').textContent = error.message;
      }
      return;
    }
    try {
      const next = Personal.saveVersion(entryFor(opened), editingVersion, editingVersion.preferred);
      if (!commitNotebook({ ...notebook, [opened]: next })) throw Error(notebookMessage);
      selectedVersion = editingVersion.id;
      editingVersion = null;
      undoVersion = null;
      notebookMessage = 'Recipe version saved.';
      refreshPersonal();
      $('#recipe-version').focus();
    } catch (error) {
      $('#version-status').textContent = error.message;
    }
  });
  $('#recipe-content').addEventListener('click', (e) => {
    const link = e.target.closest('[data-open]');
    if (link && !editingVersion) {
      openRecipe(link.dataset.open, link.dataset.version);
      return;
    }
    const id = e.target.id;
    if (id === 'create-version') startVersionEditor(false);
    if (id === 'edit-version') startVersionEditor(true);
    if (id === 'add-version-ingredient') {
      readVersionDraft();
      if (editingVersion.ingredients.length < 30)
        editingVersion.ingredients.push(['', '', 'source']);
      renderVersionEditor();
      document.querySelector('.version-ingredient:last-child [data-name]').focus();
    }
    if (e.target.matches('[data-remove-row]')) {
      readVersionDraft();
      editingVersion.ingredients.splice(Number(e.target.dataset.removeRow), 1);
      renderVersionEditor();
      $('#add-version-ingredient').focus();
    }
    if (id === 'cancel-version') {
      const returnTo = editingVersion.kind === 'drink' ? editingVersion.returnTo : opened;
      editingVersion = null;
      notebookMessage = 'Changes cancelled.';
      if (!returnTo || !drinks.some((d) => d.id === returnTo)) {
        $('#recipe').close();
        return;
      }
      opened = returnTo;
      recipeContent();
      ($('#create-version') ?? $('#edit-drink'))?.focus();
    }
    if (id === 'new-from-this') startDrinkEditor('from');
    if (id === 'edit-drink') startDrinkEditor('edit');
    if (id === 'delete-drink' || id === 'keep-drink') {
      confirmingDelete = id === 'delete-drink';
      recipeContent();
      $(confirmingDelete ? '#keep-drink' : '#delete-drink').focus();
    }
    if (id === 'confirm-delete-drink') {
      const name = currentDrink()?.name;
      if (deleteCustomDrink(opened)) {
        confirmingDelete = false;
        $('#recipe').close();
        rebuildDrinks();
        showToast(`Deleted ${name}.`);
      }
    }
    if (id === 'prefer-version') {
      if (
        commitNotebook({
          ...notebook,
          [opened]: { ...entryFor(opened), preferred: selectedVersion },
        })
      ) {
        notebookMessage = selectedVersion
          ? 'Preferred recipe updated.'
          : 'Original recipe is now the default.';
        refreshPersonal();
      } else recipeContent();
      $('#recipe-version').focus();
    }
    if (id === 'delete-version') {
      const before = structuredClone(entryFor(opened));
      if (
        commitNotebook({ ...notebook, [opened]: Personal.removeVersion(before, selectedVersion) })
      ) {
        undoVersion = before;
        selectedVersion = entryFor(opened).preferred;
        notebookMessage = 'Version deleted. You can undo until you close this recipe.';
        refreshPersonal();
        $('#undo-version').focus();
      } else recipeContent();
    }
    if (id === 'undo-version' && undoVersion) {
      if (
        commitNotebook({ ...notebook, [opened]: { ...undoVersion, notes: entryFor(opened).notes } })
      ) {
        undoVersion = null;
        selectedVersion = entryFor(opened).preferred;
        notebookMessage = 'Version restored.';
        refreshPersonal();
        $('#recipe-version').focus();
      } else recipeContent();
    }
  });
}
function availabilityBadge(d) {
  if (!pantry.size) return '';
  const a = availabilityOf(d);
  return `<div class="bar-badge ${a.ready ? 'ready' : ''}">${a.ready ? '✓ Can make now' : a.missing.length === 1 ? `Missing: ${escapeHtml(a.missing[0])}` : `${a.missing.length} ingredients missing`}</div>`;
}
function recipeAvailability(d) {
  const a = availabilityOf(d);
  return `<div class="recipe-availability"><strong>${a.ready ? '✓ Your bar has the required ingredients' : `Missing from your bar: ${escapeHtml(a.missing.join(', '))}`}</strong>${a.skipped.length ? `<p>Optional garnish not required: ${escapeHtml(a.skipped.join(', '))}.</p>` : ''}${a.matched
    .filter((m) => Bar.canonical(m.ingredient) !== m.using)
    .map((m) => `<p>Using ${escapeHtml(labelFor(m.using))} for ${escapeHtml(m.ingredient)}.</p>`)
    .join('')}</div>`;
}
function initializeMixing() {
  $('#availability').onchange = (e) => {
    availabilityMode = e.target.value;
    render();
  };
  $('#ignore-garnishes').onchange = (e) => {
    ignoreGarnishes = e.target.checked;
    store('drinker-ignore-garnishes', ignoreGarnishes);
    renderBar();
    render();
  };
  $('#recipe-content').addEventListener('click', (e) => {
    if (e.target.id === 'start-mixing') {
      mixing = true;
      mixDrink = currentDrink();
      mixChecked.clear();
      stepChecked.clear();
      $('#recipe').classList.add('mixing');
      renderMix();
      $('#mix-title').focus();
    }
    if (e.target.id === 'exit-mixing') {
      mixing = false;
      $('#recipe').classList.remove('mixing');
      recipeContent();
      $('#start-mixing').focus();
    }
    if (e.target.id === 'reset-mix') {
      mixChecked.clear();
      stepChecked.clear();
      renderMix();
      $('#reset-mix').focus();
    }
  });
  $('#recipe-content').addEventListener('change', (e) => {
    if (e.target.id === 'recipe-servings') {
      servings = Number(e.target.value);
      recipeContent();
      $('#recipe-servings').focus();
    }
    if (e.target.id === 'recipe-units') {
      units = e.target.value;
      $('#units').value = units;
      store('drinker-units', units);
      recipeContent();
      $('#recipe-units').focus();
    }
    if (e.target.id === 'mix-servings') {
      servings = Number(e.target.value);
      mixChecked.clear();
      stepChecked.clear();
      renderMix();
      $('#mix-servings').focus();
    }
    if (e.target.id === 'mix-units') {
      units = e.target.value;
      $('#units').value = units;
      store('drinker-units', units);
      renderMix();
      $('#mix-units').focus();
    }
    if (e.target.matches('[data-mix-ingredient]')) {
      const n = Number(e.target.dataset.mixIngredient);
      e.target.checked ? mixChecked.add(n) : mixChecked.delete(n);
      updateMixProgress();
    }
    if (e.target.matches('[data-mix-step]')) {
      const n = Number(e.target.dataset.mixStep);
      e.target.checked ? stepChecked.add(n) : stepChecked.delete(n);
      updateMixProgress();
    }
  });
  $('#recipe').addEventListener('close', () => {
    mixing = false;
    mixDrink = null;
    $('#recipe').classList.remove('mixing');
  });
}
function scalingControls(prefix, mix = false) {
  return `<div class="mix-controls recipe-scaling"><label>Servings <select id="${prefix}-servings">${[0.5, ...Array.from({ length: 12 }, (_, n) => n + 1)].map((n) => `<option value="${n}" ${n === servings ? 'selected' : ''}>${n === 0.5 ? '½' : n}</option>`).join('')}</select></label><label>Measures <select id="${prefix}-units"><option value="oz" ${units === 'oz' ? 'selected' : ''}>oz</option><option value="ml" ${units === 'ml' ? 'selected' : ''}>ml</option></select></label>${mix ? '<button id="reset-mix">Reset checklist</button>' : ''}</div>`;
}
function scalingNote() {
  return `${servings !== 1 ? 'Quantities are totals for ' + servings + ' servings. Prepare in batches that fit your equipment. ' : ''}Descriptive or ranged measures remain per serving. Instructions stay as written. 1 oz ≈ 30 ml.`;
}
function scaledAmount(i) {
  return Catalog.measure(i, units, servings);
}
function renderMix() {
  const d = mixDrink;
  if (!d) return;
  const steps = Bar.steps(d.steps);
  $('#recipe-content').innerHTML =
    `<div class="mix-top"><p class="eyebrow">THE MIXING SESSION</p><button id="exit-mixing">← Recipe details</button></div><h2 id="recipe-title">${escapeHtml(d.name)}</h2><h3 id="mix-title" tabindex="-1">Make it, step by step</h3>${d.personalVersion ? `<p class="version-badge">★ Your version: ${escapeHtml(d.personalVersion)}</p>` : ''}${entryFor(d.id).notes ? `<aside class="mix-personal-note"><strong>Your notes</strong><p>${escapeHtml(entryFor(d.id).notes)}</p></aside>` : ''}${scalingControls('mix', true)}<p class="mix-note">${escapeHtml(d.glass)} · ${escapeHtml(d.method)} · ${scalingNote()} Check items as you gather and prepare.</p>${recipeAvailability(d)}<p id="mix-progress" role="status" aria-live="polite"></p><div class="mix-columns"><section><h3>01 / Gather your ingredients</h3><div class="mix-list">${d.ingredients.map((i, n) => `<label><input type="checkbox" data-mix-ingredient="${n}" ${mixChecked.has(n) ? 'checked' : ''}><span><strong>${escapeHtml(scaledAmount(i))}</strong> ${escapeHtml(i[0])}${ignoreGarnishes && Bar.optional(i) ? '<small>Optional garnish</small>' : ''}</span></label>`).join('')}</div></section><section><h3>02 / Bring it together</h3><div class="mix-list">${steps.map((step, n) => `<label><input type="checkbox" data-mix-step="${n}" ${stepChecked.has(n) ? 'checked' : ''}><span>${escapeHtml(step)}</span></label>`).join('')}</div></section></div><p class="recipe-note">${d.personalVersion ? 'Your version, adapted from ' + (d.source ? 'TheCocktailDB.' : 'the built-in starter recipe.') : d.source ? 'Recipe via TheCocktailDB.' : d.custom ? 'Your own recipe.' : 'Built-in starter recipe.'} Checklists reset when you close this recipe. Changing servings resets both checklists.</p>`;
  updateMixProgress();
}
function updateMixProgress() {
  const total = mixDrink.ingredients.length + Bar.steps(mixDrink.steps).length;
  const done = mixChecked.size + stepChecked.size;
  $('#mix-progress').style.setProperty('--progress', Math.round((done / total) * 100) + '%');
  $('#mix-progress').textContent =
    done === total
      ? '✓ Nicely done. Your cocktail is ready.'
      : `${done} of ${total} items complete`;
}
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

// API key settings. The key is verified and stored by the desktop app; the page never reads it back.
async function refreshKeyStatus() {
  const status = window.drinker
    ? await window.drinker.keyStatus()
    : { hasKey: false, encrypted: false };
  $('#key-current').textContent = status.hasKey
    ? `A key is saved on this computer${status.encrypted ? ', encrypted by your operating system' : ' (your system offers no encryption, so it is stored as plain text)'}.`
    : 'No key saved. The Drinker shows its starter recipes until you add one.';
  $('#remove-key').hidden = !status.hasKey;
  return status;
}
async function openSettings() {
  $('#key-message').textContent = '';
  $('#api-key').value = '';
  resetDataSettings();
  $('#settings').showModal();
  await refreshKeyStatus();
  $('#api-key').focus();
}
$('#open-settings').onclick = openSettings;
$('#connect-catalog').onclick = openSettings;
$('#close-settings').onclick = () => $('#settings').close();
$('#settings').addEventListener('click', (e) => {
  if (e.target === $('#settings')) {
    const r = e.target.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      $('#settings').close();
  }
});
$('#key-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const key = $('#api-key').value.trim();
  if (!key) {
    $('#key-message').textContent = 'Enter your API key first.';
    return;
  }
  if (!window.drinker) return;
  const button = $('#save-key');
  button.disabled = true;
  $('#key-message').textContent = 'Checking your key with TheCocktailDB…';
  try {
    const result = await window.drinker.setApiKey(key);
    if (!result.ok) {
      $('#key-message').textContent = result.message;
      return;
    }
    $('#api-key').value = '';
    $('#settings').close();
    showToast('API key saved. Importing recipes…');
    await loadCatalog({ force: true });
    refreshOffline();
  } finally {
    button.disabled = false;
  }
});
$('#remove-key').onclick = async () => {
  if (!window.drinker) return;
  await window.drinker.clearApiKey();
  await refreshKeyStatus();
  $('#key-message').textContent = 'Key removed. Imported recipes and photos are hidden.';
  await loadCatalog();
};

// Backup and restore. A restore replaces the stored data, keeps the previous data for one undo,
// and reloads the window so every view starts from the restored data.
const PRE_RESTORE_KEY = 'drinker-pre-restore-v1';
const RESTORE_NOTICE_KEY = 'drinker-restore-notice';
let pendingRestore = null;
function setDataMessage(message, error = false) {
  $('#data-message').textContent = message;
  $('#data-message').classList.toggle('error', error);
}
function resetDataSettings() {
  pendingRestore = null;
  $('#restore-preview').hidden = true;
  setDataMessage('');
  $('#undo-restore').hidden = !readStore(PRE_RESTORE_KEY, null);
}
function describe(data) {
  const s = Backup.summarize(data);
  return [
    plural(s.saved, 'favorite'),
    plural(s.bar, 'item') + ' on the shelf',
    `notes on ${plural(s.notes, 'drink')}`,
    plural(s.versions, 'recipe version'),
    plural(s.customDrinks, 'drink') + ' of your own',
    plural(s.customIngredients, 'bar item') + ' of your own',
    plural(s.party, 'drink') + ' in your party plan',
  ].join(', ');
}
function replaceData(data, notice) {
  const before = Backup.collect(localStorage);
  Backup.apply(localStorage, data);
  try {
    localStorage.setItem(PRE_RESTORE_KEY, JSON.stringify(before));
    sessionStorage.setItem(RESTORE_NOTICE_KEY, notice);
  } catch {
    /* The restore itself succeeded; only the undo copy could not be kept. */
  }
  location.reload();
}
$('#export-data').onclick = async () => {
  if (!window.drinker) return;
  const backup = Backup.collect(localStorage);
  setDataMessage('');
  const result = await window.drinker.saveBackup(JSON.stringify(backup, null, 2));
  if (result.ok) setDataMessage(`Saved ${result.name}: ${describe(backup.data)}.`);
  else if (!result.canceled) setDataMessage(result.message, true);
};
$('#import-data').onclick = async () => {
  if (!window.drinker) return;
  resetDataSettings();
  const file = await window.drinker.openBackup();
  if (!file.ok) {
    if (!file.canceled) setDataMessage(file.message, true);
    return;
  }
  try {
    pendingRestore = Backup.parse(file.text);
  } catch (error) {
    setDataMessage(error.message, true);
    return;
  }
  if (Backup.isEmpty(pendingRestore.data)) {
    pendingRestore = null;
    setDataMessage(`${file.name} has no favorites, bar items, notes or versions to restore.`, true);
    return;
  }
  const from =
    pendingRestore.source === 'browser'
      ? 'data copied from the browser version'
      : pendingRestore.exportedAt
        ? `a backup from ${new Date(pendingRestore.exportedAt).toLocaleString()}`
        : 'a backup';
  $('#restore-summary').textContent =
    `${file.name} is ${from}. It has ${describe(pendingRestore.data)}.`;
  $('#restore-preview').hidden = false;
  $('#confirm-restore').focus();
};
$('#cancel-restore').onclick = () => {
  resetDataSettings();
  $('#import-data').focus();
};
$('#confirm-restore').onclick = () => {
  if (!pendingRestore) return;
  try {
    replaceData(pendingRestore.data, 'Backup restored. Undo it from Settings if needed.');
  } catch (error) {
    setDataMessage(error.message, true);
  }
};
$('#undo-restore').onclick = () => {
  const before = readStore(PRE_RESTORE_KEY, null);
  if (!before) return;
  try {
    const { data } = Backup.parse(JSON.stringify(before));
    Backup.apply(localStorage, data);
    localStorage.removeItem(PRE_RESTORE_KEY);
    sessionStorage.setItem(RESTORE_NOTICE_KEY, 'Restore undone. Your previous data is back.');
    location.reload();
  } catch (error) {
    setDataMessage(error.message, true);
  }
};

// Ambient presentation is optional and remembers the preference.
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
let neonEnabled = readStore('drinker-neon', !motionPreference.matches) !== false;
function applyNeon() {
  document.body.classList.toggle('quiet', !neonEnabled);
  $('#ambient-toggle').setAttribute('aria-pressed', String(neonEnabled));
  $('#ambient-toggle').innerHTML =
    `<span class="status-dot"></span> Neon ${neonEnabled ? 'on' : 'off'}`;
}
applyNeon();
$('#ambient-toggle').addEventListener('click', () => {
  neonEnabled = !neonEnabled;
  store('drinker-neon', neonEnabled);
  applyNeon();
});
let toastTimeout;
function showToast(message) {
  $('#toast').textContent = message;
  $('#toast').classList.add('visible');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => $('#toast').classList.remove('visible'), 3200);
}
$('#surprise').addEventListener('click', () => {
  const options = [...document.querySelectorAll('#cards [data-open]')];
  if (!options.length) {
    showToast('No recipes in this mix. Clear a filter and try again.');
    return;
  }
  openRecipe(options[Math.floor(Math.random() * options.length)].dataset.open);
});
document.addEventListener('keydown', (e) => {
  if (
    e.key === '/' &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    !$('#recipe').open &&
    !e.target.closest('input,textarea,select,[contenteditable]')
  ) {
    e.preventDefault();
    showView('drinks');
    $('#search').focus();
    $('#search').scrollIntoView({
      behavior: motionPreference.matches ? 'instant' : 'smooth',
      block: 'center',
    });
  }
});
$('#hero-art').addEventListener('pointermove', (e) => {
  if (!neonEnabled || motionPreference.matches || e.pointerType === 'touch') return;
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty(
    '--art-x',
    ((e.clientX - rect.left) / rect.width - 0.5) * 14 + 'px',
  );
  e.currentTarget.style.setProperty(
    '--art-y',
    ((e.clientY - rect.top) / rect.height - 0.5) * 12 + 'px',
  );
});
$('#hero-art').addEventListener('pointerleave', (e) => {
  e.currentTarget.style.setProperty('--art-x', '0px');
  e.currentTarget.style.setProperty('--art-y', '0px');
});
