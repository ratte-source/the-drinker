/* My bar: the shelf grouped by type, ingredient search, and the user's own bar items.
   Shares state with app.js (classic scripts share one global scope). */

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
    : '<p class="shelf-empty">Your shelf is empty. Add what you have from the list on the right, or add your own item.</p>';

  const status = drinks.map(preferredDrink).map(availabilityOf);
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
  const { singles, pairs } = Bar.shoppingAdvice(drinks.map(preferredDrink), pantry, {
    ignoreGarnishes,
    extra: barRules,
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
  return `<button class="owned-chip${item ? ' custom' : ''}" data-remove="${escapeHtml(key)}" aria-label="Remove ${escapeHtml(labelFor(key))} from my bar">${item ? '<span class="chip-mark" aria-hidden="true">◆</span>' : ''}${escapeHtml(labelFor(key))}${countsAs} <span aria-hidden="true">×</span></button>`;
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
  $('#bar-owned').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-remove]');
    if (!chip) return;
    changePantry(() => pantry.delete(chip.dataset.remove));
    $('#bar-search').focus({ preventScroll: true });
  });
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
