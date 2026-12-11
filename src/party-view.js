/* Party planner: picks drinks and servings, then shows the shopping list, batching, and PDFs.
   Shares state with the other page scripts (classic scripts share one global scope). */

const PARTY_KEY = 'drinker-party-v1';
let partyPlan = Party.sanitize(readStore(PARTY_KEY, null));

function saveParty() {
  commitList(PARTY_KEY, partyPlan);
}
const inParty = (id) => partyPlan.items.some((i) => i.id === id);
const partyTarget = () => partyPlan.guests * partyPlan.perGuest;
/** Planned drinks with the user's preferred versions; drinks that no longer exist are skipped. */
function partyEntries() {
  return partyPlan.items
    .map((item) => {
      const drink = drinks.find((d) => d.id === item.id);
      return drink ? { item, drink: preferredDrink(drink), servings: item.servings } : null;
    })
    .filter(Boolean);
}

function formatVolume(ml) {
  if (units === 'ml') return ml >= 1000 ? `${Math.round(ml / 100) / 10} L` : `${Math.round(ml)} ml`;
  const oz = Math.round((ml / 30) * 4) / 4;
  return ml >= 1000 ? `${oz} oz (${Math.round(ml / 100) / 10} L)` : `${oz} oz`;
}
const formatCounts = (counts) =>
  Object.entries(counts)
    .map(([unit, n]) => `${Math.round(n * 100) / 100} ${unit}`)
    .join(' · ');
function rowAmount(row) {
  const parts = [];
  if (row.ml) parts.push(formatVolume(row.ml));
  if (Object.keys(row.counts).length) parts.push(formatCounts(row.counts));
  if (row.asNeeded) parts.push(parts.length ? 'plus some to taste' : 'As needed');
  return parts.join(' · ');
}
const bottleNote = (row) =>
  row.bottles
    ? `${Math.max(1, Math.ceil(row.bottles))} × 750 ml bottle${row.bottles > 1 ? 's' : ''}`
    : '';

function partyList() {
  return Party.shoppingList(partyEntries(), {
    inventory: pantry,
    extra: barRules,
    swaps: allowSwaps,
    categoryOf,
  });
}

function renderPartyItems(entries) {
  const missing = partyPlan.items.filter((i) => !drinks.some((d) => d.id === i.id));
  $('#party-items').innerHTML =
    entries
      .map(
        ({ drink, servings }) =>
          `<li><button class="link-button" data-open="${escapeHtml(drink.id)}">${escapeHtml(drink.name)}</button><span class="party-method">${escapeHtml(drink.method)}</span><label class="party-servings">Servings<input type="number" min="1" max="999" value="${servings}" data-servings="${escapeHtml(drink.id)}" /></label><button class="remove-button" data-unplan="${escapeHtml(drink.id)}" aria-label="Remove ${escapeHtml(drink.name)} from the party">×</button></li>`,
      )
      .join('') +
      missing
        .map(
          (i) =>
            `<li class="party-missing"><span>A drink that's no longer in your collection</span><button class="remove-button" data-unplan="${escapeHtml(i.id)}" aria-label="Remove it from the party">×</button></li>`,
        )
        .join('') ||
    '<li class="party-empty">No drinks yet. Add some below, or open any recipe and choose “Add to party”.</li>';
  const planned = entries.reduce((sum, e) => sum + e.servings, 0);
  $('#party-target').innerHTML = entries.length
    ? `${plural(planned, 'drink')} planned for ${plural(partyPlan.guests, 'guest')} (${partyTarget()} at ${plural(partyPlan.perGuest, 'drink')} each). <button class="link-button" id="split-evenly">Split evenly</button>`
    : `Target: ${plural(partyTarget(), 'drink')} for ${plural(partyPlan.guests, 'guest')}.`;
}

function renderPartyResults() {
  const q = $('#party-search').value.trim().toLowerCase();
  let pool;
  if (q) {
    const rank = (name) => (name === q ? 0 : name.startsWith(q) ? 1 : 2);
    pool = visibleDrinks()
      .filter((d) => d.name.toLowerCase().includes(q))
      .sort((a, b) => rank(a.name.toLowerCase()) - rank(b.name.toLowerCase()));
  } else {
    const savedFirst = visibleDrinks().filter((d) => saved.has(d.id));
    const ready = visibleDrinks().filter(
      (d) => !saved.has(d.id) && availabilityOf(preferredDrink(d)).ready,
    );
    pool = [...savedFirst, ...ready];
  }
  const shown = pool.filter((d) => !inParty(d.id)).slice(0, 12);
  $('#party-results').innerHTML =
    (q ? '' : shown.length ? '<p class="options-heading">Saved and ready to mix</p>' : '') +
    shown
      .map(
        (d) =>
          `<button class="ingredient-pill" data-plan="${escapeHtml(d.id)}">＋ ${escapeHtml(d.name)}</button>`,
      )
      .join('') +
    (q && !shown.length ? '<p class="bar-no-results">No drinks match that.</p>' : '');
}

/** Whether the shelf item covering an ingredient is marked as running low. */
function lowOnShelf(key) {
  const item = [...pantry].find((x) => Bar.matches(x, key, barRules));
  return Boolean(item && Bottles.status(item, bottles[item]).low);
}
function renderPartyList(rows) {
  if (!rows.length) {
    $('#party-list').innerHTML =
      '<p class="shelf-empty">Your shopping list appears here once you add drinks.</p>';
    $('#list-summary').textContent = '';
    return;
  }
  const toBuy = rows.filter((r) => !r.have).length;
  $('#list-summary').textContent = `${toBuy} to buy · ${rows.length - toBuy} on your shelf`;
  const cost = partyEntries().reduce(
    (sum, { drink, servings: n }) => {
      const c = Bottles.drinkCost(drink, availabilityOf(drink), bottles);
      return { cost: sum.cost + c.cost * n, priced: sum.priced + c.priced };
    },
    { cost: 0, priced: 0 },
  );
  const costLine = cost.priced
    ? `<p class="cost-note">About ${money(cost.cost)} from the bottles you've priced, for everything planned.</p>`
    : '';
  $('#party-list').innerHTML =
    costLine +
    Bar.categories
      .map((category) => [category, rows.filter((r) => r.category === category)])
      .filter(([, list]) => list.length)
      .map(
        ([category, list]) =>
          `<div class="shelf-group"><h4>${escapeHtml(category)} <span>${list.length}</span></h4><ul class="shopping-list">${list
            .map(
              (r) =>
                `<li class="${r.have ? 'have' : ''}"><span class="list-mark" aria-hidden="true">${r.have ? '✓' : '○'}</span><div><strong>${escapeHtml(labelFor(r.key))}</strong><small>${r.swap ? `Using your ${escapeHtml(labelFor(r.swap))} · ` : r.have ? `On your shelf${lowOnShelf(r.key) ? ', running low' : ''} · ` : ''}${escapeHtml(r.drinks.join(', '))}</small></div><span class="list-amount">${escapeHtml(rowAmount(r))}${r.bottles ? `<small>${escapeHtml(bottleNote(r))}</small>` : ''}</span></li>`,
            )
            .join('')}</ul></div>`,
      )
      .join('') +
    `<p class="panel-help">Ice: plan on 1–2 lb (0.5–1 kg) per guest, more for shaken drinks.</p>`;
}

function batchHtml({ drink, servings }) {
  const plan = Party.batchPlan(drink, servings);
  const lines = plan.ingredients.map(
    (l) =>
      `<li><strong>${escapeHtml(l.ml ? formatVolume(l.ml) : l.count ? `${Math.round(l.count * 100) / 100} ${l.unit}` : l.original || 'As needed')}</strong> ${escapeHtml(l.name)}</li>`,
  );
  const pour = formatVolume(plan.perGlass);
  const withWater = formatVolume(plan.perGlass + plan.water / servings);
  let how;
  if (plan.style === 'stirred')
    how = `Stir in the water, chill for at least 2 hours, then pour about ${withWater} per glass.`;
  else if (plan.style === 'shaken')
    how = `Shake about ${pour} of the batch per drink with ice. To skip the shaker, add the water, chill it well and pour about ${withWater} per glass.`;
  else how = `Pour about ${pour} per glass over ice.`;
  if (plan.water)
    lines.push(
      `<li class="batch-water"><strong>${escapeHtml(formatVolume(plan.water))}</strong> Cold water${plan.style === 'shaken' ? ', only if not shaking' : ', for dilution'}</li>`,
    );
  const tops = plan.topUps.length
    ? `<p>Then top each glass with ${plan.topUps.map((t) => `${escapeHtml(t.name)}${t.original ? ` (${escapeHtml(t.original)})` : ''}`).join(' and ')}.</p>`
    : '';
  const unmeasured = plan.ingredients.some((l) => !l.ml && !l.count)
    ? '<p class="batch-note">Some amounts aren’t measured in the recipe; add them to taste.</p>'
    : '';
  return `<article class="batch-card"><p class="eyebrow">${escapeHtml(plan.style[0].toUpperCase() + plan.style.slice(1))} / ${plural(servings, 'serving')}</p><h4>${escapeHtml(drink.name)}</h4><ul>${lines.join('')}</ul><p>${how}</p>${tops}${unmeasured}</article>`;
}

function renderParty() {
  $('#tab-party-count').textContent = partyPlan.items.length;
  if ($('#view-party').hidden && !document.body.dataset.print) return;
  if (document.activeElement !== $('#party-title')) $('#party-title').value = partyPlan.title;
  if (document.activeElement !== $('#party-guests')) $('#party-guests').value = partyPlan.guests;
  if (document.activeElement !== $('#party-per-guest'))
    $('#party-per-guest').value = partyPlan.perGuest;
  const entries = partyEntries();
  renderPartyItems(entries);
  renderPartyResults();
  renderPartyList(partyList());
  $('#party-batches').innerHTML = entries.length
    ? entries.map(batchHtml).join('')
    : '<p class="shelf-empty">Batching instructions appear here for each drink.</p>';
  $('#clear-party').disabled = !entries.length && !partyPlan.title;
  $('#party-menu-pdf').disabled = !entries.length;
  $('#party-sheet-pdf').disabled = !entries.length;
}

function changeParty(next, { quiet = false } = {}) {
  partyPlan = Party.sanitize(next);
  saveParty();
  if (!quiet) renderParty();
  else $('#tab-party-count').textContent = partyPlan.items.length;
}
function addToParty(id) {
  if (inParty(id)) return false;
  if (partyPlan.items.length >= Party.MAX_ITEMS) {
    showToast(`A party can have up to ${Party.MAX_ITEMS} drinks.`);
    return false;
  }
  const count = partyPlan.items.length + 1;
  const servings = Math.max(1, Math.round(partyTarget() / count));
  changeParty({ ...partyPlan, items: [...partyPlan.items, { id, servings }] });
  return true;
}

/** The button shown in every recipe. */
function partyButton(id) {
  return inParty(id)
    ? '<button id="add-to-party" class="party-toggle in-party" aria-pressed="true">✓ In your party</button>'
    : '<button id="add-to-party" class="party-toggle" aria-pressed="false">＋ Add to party</button>';
}

// Printing. The print sheet is the only thing visible on paper (see @media print).
function printTitle() {
  return partyPlan.title || 'Tonight’s drinks';
}
function menuSheet(entries) {
  return `<div class="print-menu"><p class="print-eyebrow">THE DRINKER</p><h1>${escapeHtml(printTitle())}</h1>${entries
    .map(
      ({ drink }) =>
        `<section><h2>${escapeHtml(drink.name)}</h2><p>${escapeHtml(
          drink.ingredients
            .filter((i) => !Bar.assumed(i[0]))
            .map((i) => i[0])
            .join(' · '),
        )}</p></section>`,
    )
    .join('')}</div>`;
}
function shoppingSheet(entries) {
  const rows = partyList();
  return `<div class="print-list"><h1>${escapeHtml(printTitle())}</h1><p>${plural(partyPlan.guests, 'guest')} · ${entries.map((e) => `${escapeHtml(e.drink.name)} ×${e.servings}`).join(', ')}</p><h2>Shopping list</h2><ul>${rows
    .map(
      (r) =>
        `<li><span class="print-box">${r.have ? '✓' : ''}</span><strong>${escapeHtml(labelFor(r.key))}</strong> — ${escapeHtml(rowAmount(r))}${r.bottles ? ` (${escapeHtml(bottleNote(r))})` : ''}${r.swap ? ` · using your ${escapeHtml(labelFor(r.swap))}` : r.have ? ' · on your shelf' : ''}</li>`,
    )
    .join(
      '',
    )}<li><span class="print-box"></span><strong>Ice</strong> — 1–2 lb (0.5–1 kg) per guest</li></ul><h2>Batching</h2><div class="print-batches">${entries.map(batchHtml).join('')}</div></div>`;
}
async function savePartyPdf(kind) {
  const entries = partyEntries();
  if (!entries.length || !window.drinker?.savePdf) return;
  $('#print-sheet').innerHTML = kind === 'menu' ? menuSheet(entries) : shoppingSheet(entries);
  document.body.dataset.print = kind;
  try {
    const name = `${
      printTitle()
        .replace(/[^\p{L}\p{N} _-]+/gu, '')
        .trim() || 'Party'
    } ${kind === 'menu' ? 'menu' : 'shopping list'}`;
    const result = await window.drinker.savePdf(name);
    if (result.ok) showToast(`Saved ${result.name}.`);
    else if (!result.canceled) showToast(result.message);
  } finally {
    delete document.body.dataset.print;
    $('#print-sheet').innerHTML = '';
  }
}

function initializeParty() {
  $('#party-title').addEventListener('input', (e) =>
    changeParty({ ...partyPlan, title: e.target.value }, { quiet: true }),
  );
  $('#party-title').addEventListener('change', renderParty);
  for (const [id, field] of [
    ['#party-guests', 'guests'],
    ['#party-per-guest', 'perGuest'],
  ])
    $(id).addEventListener('change', (e) => changeParty({ ...partyPlan, [field]: e.target.value }));
  $('#party-search').addEventListener('input', renderPartyResults);
  $('#view-party').addEventListener('click', (e) => {
    const plan = e.target.closest('[data-plan]');
    const unplan = e.target.closest('[data-unplan]');
    if (plan) {
      addToParty(plan.dataset.plan);
      $('#party-search').focus({ preventScroll: true });
    }
    if (unplan)
      changeParty({
        ...partyPlan,
        items: partyPlan.items.filter((i) => i.id !== unplan.dataset.unplan),
      });
    if (e.target.id === 'split-evenly') changeParty(Party.splitEvenly(partyPlan));
  });
  $('#party-items').addEventListener('change', (e) => {
    const id = e.target.dataset.servings;
    if (!id) return;
    changeParty({
      ...partyPlan,
      items: partyPlan.items.map((i) => (i.id === id ? { ...i, servings: e.target.value } : i)),
    });
  });
  // Starting over asks for a second click instead of a dialog.
  let confirmTimer = null;
  $('#clear-party').onclick = (e) => {
    if (!confirmTimer) {
      e.target.textContent = 'Select again to clear the plan';
      confirmTimer = setTimeout(() => {
        confirmTimer = null;
        e.target.textContent = 'Start over';
      }, 4000);
      return;
    }
    clearTimeout(confirmTimer);
    confirmTimer = null;
    e.target.textContent = 'Start over';
    changeParty({ ...Party.empty(), guests: partyPlan.guests, perGuest: partyPlan.perGuest });
    showToast('Cleared the party plan.');
  };
  $('#party-menu-pdf').onclick = () => savePartyPdf('menu');
  $('#party-sheet-pdf').onclick = () => savePartyPdf('sheet');
  $('#recipe-content').addEventListener('click', (e) => {
    if (e.target.id !== 'add-to-party') return;
    if (inParty(opened)) {
      changeParty({ ...partyPlan, items: partyPlan.items.filter((i) => i.id !== opened) });
      showToast('Removed from your party.');
    } else if (addToParty(opened)) showToast('Added to your party plan.');
    e.target.outerHTML = partyButton(opened);
    $('#add-to-party').focus();
  });
  renderParty();
}
