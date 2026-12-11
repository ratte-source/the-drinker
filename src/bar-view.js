/* My bar: the shelf grouped by type, ingredient search, and the user's own bar items.
   Shares state with the other page scripts (classic scripts share one global scope). */

const BAR_DEFAULTS = [
  'Gin',
  'London dry gin',
  'Whiskey',
  'Bourbon',
  'Rye whiskey',
  'Scotch',
  'Rum',
  'White rum',
  'Dark rum',
  'Vodka',
  'Tequila',
  'Blanco tequila',
  'Reposado tequila',
  'Brandy',
  'Cognac',
  'Lime juice',
  'Lemon juice',
  'Simple syrup',
  'Soda water',
];
let editingItemKey = null;
// Bottle details (fill level, opened date, size, price) for items on the shelf.
const BOTTLES_KEY = 'drinker-bottles-v1';
const CURRENCIES = [
  'USD',
  'EUR',
  'GBP',
  'CAD',
  'AUD',
  'NZD',
  'JPY',
  'CHF',
  'SEK',
  'NOK',
  'DKK',
  'MXN',
];
let bottles = Bottles.sanitize(readStore(BOTTLES_KEY, {}));
let currency = CURRENCIES.includes(readStore('drinker-currency', 'USD'))
  ? readStore('drinker-currency', 'USD')
  : 'USD';
let detailsKey = null;
const money = (n) => new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(n);
const LEVEL_NAMES = {
  100: 'Full',
  75: '¾ full',
  50: 'Half full',
  25: '¼ full',
  10: 'Almost empty',
};

function saveBar() {
  try {
    localStorage.setItem('drinker-bar', JSON.stringify([...pantry]));
    $('#bar-storage').textContent = '';
  } catch {
    $('#bar-storage').textContent =
      'Local storage is unavailable; your bar will last for this visit only.';
  }
}
function changePantry(update) {
  update();
  clearedPantry = null;
  saveBar();
  renderBar();
  render();
}
const categoryOf = (key) => customItemFor(key)?.category ?? Bar.category(key);

/** Every ingredient the bar can offer: defaults, recipe ingredients, your items and your shelf. */
function shelfOptions() {
  return [
    ...new Set(
      [
        ...BAR_DEFAULTS,
        ...drinks.map(preferredDrink).flatMap((d) => d.ingredients.map((i) => i[0])),
        ...customIngredients.map((i) => i.key),
        ...pantry,
      ].map(Bar.canonical),
    ),
  ].filter((x) => x && !Bar.assumed(x));
}
function ingredientUsage() {
  const usage = new Map();
  for (const d of drinks.map(preferredDrink))
    for (const key of new Set(d.ingredients.map((i) => Bar.canonical(i[0]))))
      usage.set(key, (usage.get(key) ?? 0) + 1);
  return usage;
}

function renderBar() {
  const query = $('#bar-search').value.trim();
  const q = Bar.canonical(query);
  const options = shelfOptions();
  let visible;
  if (q) {
    const lower = query.toLowerCase();
    visible = options
      .filter((x) => x.includes(q) || labelFor(x).toLowerCase().includes(lower))
      .sort((a, b) => Number(!a.startsWith(q)) - Number(!b.startsWith(q)) || a.localeCompare(b))
      .slice(0, 40);
    $('#ingredient-heading').textContent = visible.length
      ? plural(visible.length, 'match', 'matches')
      : '';
  } else {
    const usage = ingredientUsage();
    visible = options
      .filter((x) => !pantry.has(x))
      .sort((a, b) => (usage.get(b) ?? 0) - (usage.get(a) ?? 0) || a.localeCompare(b))
      .slice(0, 24);
    $('#ingredient-heading').textContent = 'Popular in the collection';
  }
  $('#ingredient-options').innerHTML = visible
    .map(
      (x) =>
        `<button class="ingredient-pill${pantry.has(x) ? ' owned' : ''}" data-toggle="${escapeHtml(x)}" aria-pressed="${pantry.has(x)}">${pantry.has(x) ? '✓' : '＋'} ${escapeHtml(labelFor(x))}</button>`,
    )
    .join('');
  const exact = options.includes(q);
  $('#bar-no-results').hidden = !q || exact;
  if (q && !exact)
    $('#bar-no-results').innerHTML =
      `${visible.length ? 'Not what you meant?' : 'Nothing matches that yet.'} <button class="link-button" id="add-typed-item">Add “${escapeHtml(query)}” as your own item</button>`;

  renderAttention();
  const groups = Bar.categories
    .map((category) => [
      category,
      [...pantry]
        .filter((key) => categoryOf(key) === category)
        .sort((a, b) => labelFor(a).localeCompare(labelFor(b))),
    ])
    .filter(([, keys]) => keys.length);
  $('#bar-owned').innerHTML = pantry.size
    ? groups
        .map(
          ([category, keys]) =>
            `<div class="shelf-group"><h4>${escapeHtml(category)} <span>${keys.length}</span></h4><div class="chips">${keys.map(shelfChip).join('')}</div></div>`,
        )
        .join('')
    : '<div class="shelf-empty"><p>Your shelf is empty. Tick off the bottles and mixers you have, and the app works out what you can make.</p><button class="primary-button" data-open-add>＋ Add to your bar</button></div>';

  const status = visibleDrinks().map(preferredDrink).map(availabilityOf);
  $('#stat-stocked').textContent = pantry.size;
  $('#stat-ready').textContent = status.filter((a) => a.ready).length;
  $('#stat-one').textContent = status.filter((a) => a.missing.length === 1).length;
  $('#bar-count').textContent = pantry.size;
  $('#clear-pantry').disabled = !pantry.size;
  $('#undo-clear-pantry').hidden = !clearedPantry;
  if (clearedPantry)
    $('#undo-clear-pantry').textContent = `Undo clear (${plural(clearedPantry.size, 'item')})`;
  renderAdvice();
  $('#known-ingredients').innerHTML = options
    .filter((x) => !customItemFor(x))
    .sort()
    .map((x) => `<option value="${escapeHtml(Bar.label(x))}"></option>`)
    .join('');
  updateTabCounts();
}
// What to buy next
function adviceDrinks(list) {
  const shown = list.slice(0, 5);
  const links = shown
    .map(
      (d) =>
        `<button class="link-button" data-open="${escapeHtml(d.id)}">${escapeHtml(d.name)}</button>`,
    )
    .join(', ');
  return list.length > shown.length ? `${links} and ${list.length - shown.length} more` : links;
}
function renderAdvice() {
  const { singles, pairs } = Bar.shoppingAdvice(visibleDrinks().map(preferredDrink), pantry, {
    ignoreGarnishes,
    extra: barRules,
    swaps: allowSwaps,
  });
  const empty = (text) => `<li class="advice-empty">${text}</li>`;
  $('#advice-singles').innerHTML = singles.length
    ? singles
        .map(
          (s) =>
            `<li><div class="advice-main"><strong>${escapeHtml(labelFor(s.key))}</strong><span class="advice-gain">+${plural(s.unlocks.length, 'drink')}</span></div><p>${adviceDrinks(s.unlocks)}</p>${s.closer ? `<small>Also brings ${plural(s.closer, 'more drink')} within one ingredient.</small>` : ''}<button class="stock-button" data-stock="${escapeHtml(s.key)}">Got it — add to shelf</button></li>`,
        )
        .join('')
    : empty(
        pantry.size
          ? 'No single ingredient unlocks a new drink yet. Try a pair, or add more of what you have.'
          : 'Add what you already have to your shelf, and suggestions appear here.',
      );
  $('#advice-pairs').innerHTML = pairs.length
    ? pairs
        .map(
          (p) =>
            `<li><div class="advice-main"><strong>${p.keys.map((k) => escapeHtml(labelFor(k))).join(' + ')}</strong><span class="advice-gain">+${plural(p.unlocks.length, 'drink')}</span></div><p>${adviceDrinks(p.unlocks)}</p><button class="stock-button" data-stock="${escapeHtml(p.keys.join('|'))}">Got both — add to shelf</button></li>`,
        )
        .join('')
    : empty('No pairs unlock more than one drink right now.');
}
function shelfChip(key) {
  const item = customItemFor(key);
  const countsAs = item?.countsAs
    ? `<small>counts as ${escapeHtml(Bar.label(item.countsAs))}</small>`
    : '';
  const b = bottles[key];
  const st = Bottles.status(key, b);
  const level =
    b?.level !== null && b?.level !== undefined
      ? `<span class="chip-level" style="--level:${b.level}%" title="${LEVEL_NAMES[b.level] ?? b.level + '%'}" aria-hidden="true"></span>`
      : '';
  const flags =
    (st.low ? '<span class="chip-flag">low</span>' : '') +
    (st.stale ? '<span class="chip-flag stale">check</span>' : '');
  const name = escapeHtml(labelFor(key));
  return `<span class="owned-chip${item ? ' custom' : ''}${detailsKey === key ? ' selected' : ''}"><button class="chip-name" data-details="${escapeHtml(key)}" aria-label="Bottle details for ${name}">${item ? '<span class="chip-mark" aria-hidden="true">◆</span>' : ''}${name}${countsAs}${level}${flags}</button><button class="chip-remove" data-remove="${escapeHtml(key)}" aria-label="Remove ${name} from my bar">×</button></span>`;
}

/** "About $1.85 a serving from your bottles", when any ingredient's bottle has a price. */
function costNote(d) {
  if (!pantry.size) return '';
  const c = Bottles.drinkCost(d, availabilityOf(d), bottles);
  if (!c.priced) return '';
  return `<p class="cost-note">About ${money(c.cost * servings)} ${servings === 1 ? 'a serving' : `for ${servings} servings`} from your bottles${c.priced < c.measured ? ` (${c.priced} of ${c.measured} measured ingredients priced)` : ''}.</p>`;
}

// Bottle details
function renderAttention() {
  const low = [];
  const stale = [];
  for (const key of pantry) {
    const st = Bottles.status(key, bottles[key]);
    if (st.low) low.push(key);
    if (st.stale) stale.push([key, st.opened]);
  }
  const link = (key, extra = '') =>
    `<button class="link-button" data-details="${escapeHtml(key)}">${escapeHtml(labelFor(key))}${extra}</button>`;
  const parts = [];
  if (low.length)
    parts.push(`<p><strong>Running low:</strong> ${low.map((k) => link(k)).join(', ')}</p>`);
  if (stale.length)
    parts.push(
      `<p><strong>Opened a while ago:</strong> ${stale.map(([k, days]) => link(k, ` (${plural(days, 'day')})`)).join(', ')}</p>`,
    );
  $('#bar-attention').innerHTML = parts.join('');
  $('#bar-attention').hidden = !parts.length;
}
function openBottleDetails(key) {
  detailsKey = key;
  const b = bottles[key] ?? {};
  const life = Bottles.shelfLife(key);
  $('#bottle-name').textContent = labelFor(key);
  $('#bottle-level').value = b.level ?? '';
  $('#bottle-opened').value = b.opened ?? '';
  $('#bottle-opened').max = new Date().toISOString().slice(0, 10);
  $('#bottle-size').value = b.size ?? '';
  $('#bottle-price').value = b.price ?? '';
  $('#bottle-currency').value = currency;
  $('#bottle-tip').textContent = life?.tip ?? '';
  $('#bottle-message').textContent = '';
  $('#bottle-form').hidden = false;
  renderBar();
  $('#bottle-level').focus();
}
function closeBottleDetails() {
  const key = detailsKey;
  detailsKey = null;
  $('#bottle-form').hidden = true;
  renderBar();
  if (key) document.querySelector(`[data-details="${CSS.escape(key)}"]`)?.focus();
}
function saveBottleDetails(e) {
  e.preventDefault();
  if (!detailsKey) return;
  const next = Bottles.sanitize({
    ...bottles,
    [detailsKey]: {
      level: $('#bottle-level').value === '' ? null : Number($('#bottle-level').value),
      opened: $('#bottle-opened').value || null,
      size: $('#bottle-size').value === '' ? null : Number($('#bottle-size').value),
      price: $('#bottle-price').value === '' ? null : Number($('#bottle-price').value),
    },
  });
  if (!commitList(BOTTLES_KEY, next)) return;
  bottles = next;
  currency = $('#bottle-currency').value;
  store('drinker-currency', currency);
  const name = labelFor(detailsKey);
  closeBottleDetails();
  render();
  showToast(`Saved details for ${name}.`);
}

// Your own items
function openItemForm({ name = '', category = '', countsAs = '', key = null } = {}) {
  editingItemKey = key;
  $('#custom-item-details').open = true;
  $('#custom-item-name').value = name;
  $('#custom-item-category').value = category;
  $('#custom-item-counts').value = countsAs;
  $('#custom-item-submit').textContent = key ? 'Save item' : 'Add to my bar';
  $('#cancel-item-edit').hidden = !key;
  $('#custom-item-message').textContent = '';
  $('#custom-item-name').focus();
}
function closeItemForm(message = '') {
  editingItemKey = null;
  $('#custom-item-form').reset();
  $('#custom-item-submit').textContent = 'Add to my bar';
  $('#cancel-item-edit').hidden = true;
  $('#custom-item-message').textContent = message;
}
function setCustomIngredients(next) {
  if (!commitList('drinker-custom-ingredients-v1', next)) return false;
  customIngredients = next;
  barRules = Custom.rulesFor(customIngredients);
  drinks = composeDrinks();
  rebuildControls();
  return true;
}
function submitCustomItem(e) {
  e.preventDefault();
  let item;
  try {
    item = Custom.validateIngredient({
      name: $('#custom-item-name').value,
      category: $('#custom-item-category').value,
      countsAs: $('#custom-item-counts').value,
    });
  } catch (error) {
    $('#custom-item-message').textContent = error.message;
    return;
  }
  const clash = customItemFor(item.key);
  if (clash && clash.key !== editingItemKey) {
    $('#custom-item-message').textContent =
      `You already have ${clash.name}. Edit it from My creations.`;
    return;
  }
  if (!editingItemKey && shelfOptions().includes(item.key) && !item.countsAs) {
    changePantry(() => pantry.add(item.key));
    closeItemForm(
      `${labelFor(item.key)} is already a known ingredient, so it's now on your shelf.`,
    );
    return;
  }
  const previousKey = editingItemKey;
  const others = customIngredients.filter((i) => i.key !== previousKey);
  if (!setCustomIngredients([...others, item])) return;
  changePantry(() => {
    if (previousKey && previousKey !== item.key && pantry.delete(previousKey)) pantry.add(item.key);
    if (!previousKey) pantry.add(item.key);
  });
  closeItemForm(previousKey ? `Saved ${item.name}.` : `Added ${item.name} to your bar.`);
}
function editCustomItem(key) {
  const item = customItemFor(key);
  if (!item) return;
  location.hash = '#bar';
  openItemForm({
    key,
    name: item.name,
    category: item.category,
    countsAs: item.countsAs ? Bar.label(item.countsAs) : '',
  });
}
function removeCustomItem(key) {
  const item = customItemFor(key);
  if (!item || !setCustomIngredients(customIngredients.filter((i) => i.key !== key))) return;
  changePantry(() => pantry.delete(key));
  showToast(`Removed ${item.name}.`);
}

function initializeBarView() {
  $('#custom-item-category').innerHTML =
    '<option value="">Decide for me</option>' +
    Bar.categories.map((c) => `<option>${escapeHtml(c)}</option>`).join('');
  $('#bar-search').addEventListener('input', renderBar);
  $('#ingredient-options').addEventListener('click', (e) => {
    const pill = e.target.closest('[data-toggle]');
    if (!pill) return;
    const key = pill.dataset.toggle;
    changePantry(() => (pantry.has(key) ? pantry.delete(key) : pantry.add(key)));
    [...document.querySelectorAll('#ingredient-options [data-toggle]')]
      .find((b) => b.dataset.toggle === key)
      ?.focus({ preventScroll: true });
  });
  $('#view-bar').addEventListener('click', (e) => {
    const details = e.target.closest('[data-details]');
    if (details) openBottleDetails(details.dataset.details);
  });
  $('#bar-owned').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-remove]');
    if (!chip) return;
    if (detailsKey === chip.dataset.remove) closeBottleDetails();
    changePantry(() => pantry.delete(chip.dataset.remove));
    if (!$('#add-panel').inert) $('#bar-search').focus({ preventScroll: true });
  });
  $('#bottle-currency').innerHTML = CURRENCIES.map((c) => `<option>${c}</option>`).join('');
  $('#bottle-form').addEventListener('submit', saveBottleDetails);
  $('#close-bottle').onclick = closeBottleDetails;
  $('#bottle-today').onclick = () =>
    ($('#bottle-opened').value = new Date().toISOString().slice(0, 10));
  $('#remove-bottle').onclick = () => {
    const key = detailsKey;
    closeBottleDetails();
    changePantry(() => pantry.delete(key));
    showToast(`Removed ${labelFor(key)} from your shelf.`);
  };
  $('#bar-no-results').addEventListener('click', (e) => {
    if (e.target.id === 'add-typed-item') openItemForm({ name: $('#bar-search').value.trim() });
  });
  $('#clear-pantry').onclick = () => {
    if (!pantry.size) return;
    const previous = new Set(pantry);
    changePantry(() => pantry.clear());
    clearedPantry = previous;
    renderBar();
    $('#undo-clear-pantry').focus();
  };
  $('#undo-clear-pantry').onclick = () => {
    const previous = clearedPantry;
    if (!previous) return;
    changePantry(() => previous.forEach((x) => pantry.add(x)));
    $('#clear-pantry').focus();
  };
  $('#custom-item-form').addEventListener('submit', submitCustomItem);
  $('.advisor').addEventListener('click', (e) => {
    const button = e.target.closest('[data-stock]');
    if (!button) return;
    const keys = button.dataset.stock.split('|');
    changePantry(() => keys.forEach((k) => pantry.add(k)));
    showToast(`Added ${keys.map(labelFor).join(' and ')} to your shelf.`);
    $('#advisor-title').focus?.();
  });
  $('#cancel-item-edit').onclick = () => closeItemForm();
  document.querySelectorAll('[data-show]').forEach((button) =>
    button.addEventListener('click', () => {
      availabilityMode = button.dataset.show;
      $('#availability').value = availabilityMode;
      render();
      location.hash = '#collection';
    }),
  );
}
