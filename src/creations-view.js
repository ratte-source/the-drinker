/* My creations: the user's own drinks, their versions of catalog drinks, and their bar items. */

function versionEntries() {
  return Object.entries(notebook).flatMap(([drinkId, entry]) =>
    entry.versions.map((version) => ({ drinkId, entry, version })),
  );
}

function renderCreations() {
  const mine = drinks.filter((d) => d.custom);
  $('#my-drinks').innerHTML =
    mine.map(cardHtml).join('') +
    `<button class="card new-drink-card" id="new-drink-card"><span aria-hidden="true">＋</span><strong>New drink</strong><small>Start from scratch, or open any recipe and choose “Start a new drink from this”.</small></button>`;

  const versions = versionEntries();
  $('#my-versions').innerHTML = versions.length
    ? versions
        .map(({ drinkId, entry, version }) => {
          const original = drinks.find((d) => d.id === drinkId);
          const detail = original
            ? `Your version of ${escapeHtml(original.name)}${entry.preferred === version.id ? ' · Preferred' : ''}`
            : 'The original recipe is not loaded. Add your API key in Settings to see it.';
          return `<div class="creation-row"><div><strong>★ ${escapeHtml(version.title)}</strong><span>${detail}</span></div>${original ? `<button data-open="${escapeHtml(drinkId)}" data-version="${escapeHtml(version.id)}">Open ↗</button>` : ''}</div>`;
        })
        .join('')
    : '<p class="creation-empty">No versions yet. Open any recipe and choose “Make it my own” to adjust it.</p>';

  $('#my-items').innerHTML = customIngredients.length
    ? [...customIngredients]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map(
          (item) =>
            `<div class="creation-row"><div><strong>◆ ${escapeHtml(item.name)}</strong><span>${escapeHtml(item.category)}${item.countsAs ? ` · counts as ${escapeHtml(Bar.label(item.countsAs))}` : ''} · ${pantry.has(item.key) ? 'on your shelf' : 'not on your shelf'}</span></div><div class="row-actions"><button data-edit-item="${escapeHtml(item.key)}">Edit</button><button data-remove-item="${escapeHtml(item.key)}">Remove</button></div></div>`,
        )
        .join('')
    : '<p class="creation-empty">No items of your own yet. In My bar, search for something and choose “Add as your own item”.</p>';

  renderJournal();
  $('#my-drinks-count').textContent = mine.length;
  $('#my-versions-count').textContent = versions.length;
  $('#my-items-count').textContent = customIngredients.length;
}

function updateTabCounts() {
  $('#tab-bar-count').textContent = pantry.size;
  $('#tab-creations-count').textContent =
    customDrinks.length + versionEntries().length + customIngredients.length;
}

function initializeCreations() {
  $('#new-drink').onclick = newDrink;
  $('#my-drinks').addEventListener('click', (e) => {
    if (e.target.closest('#new-drink-card')) newDrink();
  });
  $('#my-items').addEventListener('click', (e) => {
    const edit = e.target.closest('[data-edit-item]');
    const remove = e.target.closest('[data-remove-item]');
    if (edit) editCustomItem(edit.dataset.editItem);
    if (remove) removeCustomItem(remove.dataset.removeItem);
  });
}
