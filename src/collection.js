/* The Drinks view: cards, filters, search, and the hero. */
function photoSrc(d) {
  if (d.custom && d.photo) return `creations/${d.id}.jpg?v=${d.photo}`;
  if (d.image && d.sourceId) return `photos/${d.sourceId}.jpg`;
  return '';
}
function art(d, detail = false) {
  return `<div class="drink-art ${d.shape}${detail ? ' detail-art' : ''}" style="--bg:${d.bg};--drink:${d.color};--garnish:${d.garnish}"><div class="mini-glass" aria-hidden="true"></div>${photoSrc(d) ? `<img src="${escapeHtml(photoSrc(d))}" alt="${escapeHtml(d.name)}" loading="${detail ? 'eager' : 'lazy'}" decoding="async">` : ''}</div>`;
}
function watchImages(root) {
  root
    .querySelectorAll('img')
    .forEach((img) => img.addEventListener('error', () => img.remove(), { once: true }));
}
function render() {
  const query = $('#search').value.trim().toLowerCase();
  const list = visibleDrinks()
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
  const sorted = sortDrinks(list);
  lastResults = sorted;
  const key = [
    query,
    base,
    collectionMode,
    availabilityMode,
    sortMode,
    perPage,
    showDuplicates,
  ].join('|');
  if (key !== listingKey) page = 1;
  listingKey = key;
  const size = perPage === 'all' ? Math.max(sorted.length, 1) : Number(perPage);
  const pages = Math.max(1, Math.ceil(sorted.length / size));
  page = Math.min(Math.max(1, page), pages);
  const shown = sorted.slice((page - 1) * size, page * size);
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
  $('#cards').innerHTML = shown.map(cardHtml).join('');
  renderPager(sorted.length, pages, size);
  $('#toggle-duplicates').hidden = !hiddenCount;
  $('#toggle-duplicates').textContent = showDuplicates
    ? `Hide ${plural(hiddenCount, 'duplicate')}`
    : `Show ${plural(hiddenCount, 'hidden duplicate')}`;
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
  const tasted = tastingBadge(d.id);
  if (tasted) badges.push(tasted);
  if (!badges.length && entryFor(d.id).notes)
    badges.push('<div class="version-badge">✎ Personal notes</div>');
  return badges.join('');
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
$('#sort').value = sortMode;
$('#sort').onchange = (e) => {
  sortMode = e.target.value;
  store('drinker-sort', sortMode);
  render();
};
$('#toggle-duplicates').onclick = () => {
  showDuplicates = !showDuplicates;
  store('drinker-show-duplicates', showDuplicates);
  render();
  renderBar();
};
$('#reset').onclick = () => {
  base = 'All spirits';
  collectionMode = 'all';
  $('#search').value = '';
  availabilityMode = 'all';
  $('#availability').value = 'all';
  render();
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

$('#surprise').addEventListener('click', () => {
  // Picks from everything that matches, not just the page on screen.
  if (!lastResults.length) {
    showToast('No recipes in this mix. Clear a filter and try again.');
    return;
  }
  openRecipe(lastResults[Math.floor(Math.random() * lastResults.length)].id);
});

// Paging
/** Page numbers to show: first, last, and two either side of the current one, with gaps. */
function pageList(current, total) {
  const keep = new Set([1, total]);
  for (let n = current - 2; n <= current + 2; n++) if (n > 1 && n < total) keep.add(n);
  const list = [];
  let prev = 0;
  for (const n of [...keep].sort((a, b) => a - b)) {
    if (n - prev > 1) list.push(null);
    list.push(n);
    prev = n;
  }
  return list;
}
function renderPager(total, pages, size) {
  const first = total ? (page - 1) * size + 1 : 0;
  const last = Math.min(total, page * size);
  $('#page-range').textContent = total
    ? pages > 1
      ? `Showing ${first}–${last} of ${total}`
      : `Showing all ${total}`
    : '';
  $('#per-page').value = perPage;
  $('#pager').hidden = !total;
  const nav = $('#page-links');
  nav.hidden = pages < 2;
  if (pages < 2) {
    nav.innerHTML = '';
    return;
  }
  nav.innerHTML =
    `<button data-page="${page - 1}" ${page === 1 ? 'disabled' : ''} aria-label="Previous page">‹ Prev</button>` +
    pageList(page, pages)
      .map((n) =>
        n === null
          ? '<span class="page-gap" aria-hidden="true">…</span>'
          : `<button data-page="${n}" ${n === page ? 'aria-current="page" class="current"' : ''} aria-label="Page ${n}">${n}</button>`,
      )
      .join('') +
    `<button data-page="${page + 1}" ${page === pages ? 'disabled' : ''} aria-label="Next page">Next ›</button>`;
}
function goToPage(n) {
  page = n;
  render();
  const cards = $('#cards');
  cards.classList.remove('page-enter');
  void cards.offsetWidth;
  cards.classList.add('page-enter');
  $('.results-line').scrollIntoView({
    behavior: motionPreference.matches ? 'instant' : 'smooth',
    block: 'start',
  });
}
$('#page-links').addEventListener('click', (e) => {
  const button = e.target.closest('[data-page]');
  if (!button || button.disabled) return;
  goToPage(Number(button.dataset.page));
  $('#page-links .current')?.focus({ preventScroll: true });
});
$('#per-page').addEventListener('change', (e) => {
  perPage = e.target.value;
  store('drinker-per-page', perPage);
  render();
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
