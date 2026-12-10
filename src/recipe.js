/* The recipe dialog: details, version and creation controls, availability. */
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
  // Imported drinks have no real description, only their first ingredients; don't repeat those.
  const echo =
    d.description ===
    d.ingredients
      .slice(0, 3)
      .map((i) => i[0])
      .join(' · ');
  $('#recipe-content').innerHTML =
    `${art(d, true)}<p class="eyebrow">${escapeHtml(d.base)} / ${escapeHtml(d.method)} / ${escapeHtml(d.glass)}</p><h2 id="recipe-title">${escapeHtml(d.name)}</h2>${d.description && !echo ? `<p>${escapeHtml(d.description)}</p>` : ''}${d.custom ? '' : versionPicker(d)}${pantry.size ? recipeAvailability(d) : ''}<div class="recipe-actions"><button class="primary-button" id="start-mixing">Let’s make it ↗</button>${partyButton(opened)}${madeItButton()}</div><h3>Ingredients <small id="serving-summary">(${servings} ${servings === 1 ? 'serving' : 'servings'})</small></h3>${scalingControls('recipe')}<ul id="recipe-amounts">${d.ingredients.map((i) => `<li><strong>${escapeHtml(scaledAmount(i))}</strong> ${escapeHtml(i[0])}</li>`).join('')}</ul>${costNote(d)}<p class="scaling-note">${scalingNote()}</p><h3>Make it</h3><p class="instructions">${escapeHtml(d.steps)}</p><h3>Make it yours</h3>${d.custom ? customControls(d) : versionControls(d)}<p class="recipe-note">${d.source ? `${d.personalVersion ? 'Original recipe and photo' : 'Recipe and photo'}: <a href="https://www.thecocktaildb.com/drink/${d.sourceId}" target="_blank" rel="noopener noreferrer">TheCocktailDB ↗</a>.` : d.custom ? 'Your own recipe.' : 'Built-in starter recipe.'} Measures use 1 oz ≈ 30 ml. Other measures are shown as supplied.</p>`;
  $('#recipe-content').insertAdjacentHTML('beforeend', journalPanel() + notebookPanel());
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
  endMixing();
  opened = id;
  openedBase = drinks.find((d) => d.id === id) ?? null;
  recipeContent();
  $('#recipe-content h2').id = 'recipe-title';
  if (!$('#recipe').open) $('#recipe').showModal();
  $('#recipe').scrollTop = 0;
}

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

/** Near the top, and only once you have versions: which recipe you're looking at. */
function versionPicker(d) {
  const e = entryFor(opened);
  if (!e.versions.length) return '';
  return `<label class="version-picker">Recipe<select id="recipe-version"><option value="">Original recipe${!e.preferred ? ' · Default' : ''}</option>${e.versions.map((v) => `<option value="${escapeHtml(v.id)}" ${v.id === selectedVersion ? 'selected' : ''}>★ ${escapeHtml(v.title)}${e.preferred === v.id ? ' · Preferred' : ''}</option>`).join('')}</select></label>`;
}
function versionControls(d) {
  const e = entryFor(opened);
  return `<section class="version-controls"><p>${d.personalVersion ? `Showing your version, “${escapeHtml(d.personalVersion)}”. The original is in the Recipe list at the top.` : e.versions.length ? 'Showing the original recipe.' : 'Adjust this recipe into your own version, or use it to start a new drink. The original never changes.'}</p>${derivedLinks(opened)}<div class="notebook-actions"><button id="create-version">Make it my own</button><button id="new-from-this">Start a new drink from this</button>${d.personalVersion ? '<button id="edit-version">Edit this version</button><button id="delete-version">Delete version</button>' : ''}${selectedVersion !== e.preferred ? `<button id="prefer-version">${selectedVersion ? 'Make preferred' : 'Use original by default'}</button>` : ''}</div><p class="notebook-status" role="status">${escapeHtml(notebookMessage)}</p>${undoVersion ? '<button id="undo-version">Undo deletion</button>' : ''}</section>`;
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
  return `<section class="version-controls"><p>${original ? `Your drink, based on <button class="link-button" data-open="${escapeHtml(original.id)}">${escapeHtml(original.name)} ↗</button>.` : 'Your drink, made from scratch.'}</p><div class="notebook-actions"><button id="edit-drink">Edit drink</button><button id="new-from-this">Duplicate as new drink</button><button id="drink-photo">${d.photo ? 'Change photo' : 'Add photo'}</button>${d.photo ? '<button id="remove-drink-photo">Remove photo</button>' : ''}<button id="delete-drink">Delete drink</button></div>${confirm}<p class="notebook-status" role="status">${escapeHtml(notebookMessage)}</p></section>`;
}
function notebookPanel() {
  return `<section class="notebook-panel" aria-labelledby="notebook-title"><p class="eyebrow">YOUR FLAVOR NOTES</p><h3 id="notebook-title">Personal notes</h3><label for="personal-notes">Tasting notes, favorite bottles, or what to try next</label><textarea id="personal-notes" maxlength="10000" rows="4" placeholder="A little less sweetness next time…">${escapeHtml(entryFor(opened).notes)}</textarea><p id="notes-status" role="status">Saved automatically on this computer. Notes apply to all versions of this drink.</p></section>`;
}

function availabilityBadge(d) {
  if (!pantry.size) return '';
  const a = availabilityOf(d);
  return `<div class="bar-badge ${a.ready ? 'ready' : ''}">${a.ready ? (a.swapped.length ? '✓ Can make, with a swap' : '✓ Can make now') : a.missing.length === 1 ? `Missing: ${escapeHtml(a.missing[0])}` : `${a.missing.length} ingredients missing`}</div>`;
}
function recipeAvailability(d) {
  const a = availabilityOf(d);
  return `<div class="recipe-availability"><strong>${a.ready ? '✓ Your bar has the required ingredients' : `Missing from your bar: ${escapeHtml(a.missing.join(', '))}`}</strong>${a.skipped.length ? `<p>Optional garnish not required: ${escapeHtml(a.skipped.join(', '))}.</p>` : ''}${a.matched
    .filter((m) => Bar.canonical(m.ingredient) !== m.using)
    .map((m) => `<p>Using ${escapeHtml(labelFor(m.using))} for ${escapeHtml(m.ingredient)}.</p>`)
    .join(
      '',
    )}${a.swapped.map((m) => `<p class="swap-note">Swap: ${escapeHtml(labelFor(m.using))} in place of ${escapeHtml(m.ingredient)}.</p>`).join('')}</div>`;
}
