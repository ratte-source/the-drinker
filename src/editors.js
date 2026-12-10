/* Editors for recipe versions and your own drinks, and the dialog's notes and actions. */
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
  endMixing();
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
    photo: existing?.photo,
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
/** Records a new photo stamp (or none) on one of your drinks. */
function setDrinkPhoto(id, photo) {
  const next = customDrinks.map((c) => {
    if (c.id !== id) return c;
    const { photo: _old, ...rest } = c;
    return photo ? { ...rest, photo } : rest;
  });
  if (!commitList('drinker-custom-drinks-v1', next)) return false;
  customDrinks = next;
  rebuildDrinks();
  recipeContent();
  return true;
}
async function chooseDrinkPhoto() {
  if (!window.drinker?.chooseDrinkPhoto) return;
  const id = opened;
  const result = await window.drinker.chooseDrinkPhoto(id);
  if (result.ok && setDrinkPhoto(id, result.stamp)) showToast('Photo added.');
  else if (!result.ok && !result.canceled) showToast(result.message);
  $('#drink-photo')?.focus();
}
async function removeDrinkPhoto() {
  const id = opened;
  await window.drinker?.removeDrinkPhoto(id);
  if (setDrinkPhoto(id, null)) showToast('Photo removed.');
  $('#drink-photo')?.focus();
}
function deleteCustomDrink(id) {
  const next = customDrinks.filter((c) => c.id !== id);
  if (!commitList('drinker-custom-drinks-v1', next)) return false;
  if (customDrinks.find((c) => c.id === id)?.photo) window.drinker?.removeDrinkPhoto(id);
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
      $('#recipe-version')?.focus();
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
      $('#recipe-version')?.focus();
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
    if (id === 'drink-photo') chooseDrinkPhoto();
    if (id === 'remove-drink-photo') removeDrinkPhoto();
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
      $('#recipe-version')?.focus();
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
        $('#recipe-version')?.focus();
      } else recipeContent();
    }
  });
}
