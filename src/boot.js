/* Section navigation and startup. Loaded last, after every view script. */

const VIEWS = ['drinks', 'bar', 'creations', 'party'];

/** Shows one section. Keeps the address in step so the tab links and Back button work. */
function showView(name, { scrollTo = null } = {}) {
  if (!VIEWS.includes(name)) name = 'drinks';
  closeDrawers();
  for (const view of VIEWS) {
    const el = $('#view-' + view);
    const show = view === name;
    // Fade in only when the section actually changes, not on every re-route.
    if (show && el.hidden) {
      el.classList.remove('view-enter');
      void el.offsetWidth;
      el.classList.add('view-enter');
    }
    el.hidden = !show;
  }
  document.querySelectorAll('[data-view]').forEach((tab) => {
    if (tab.dataset.view === name) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  });
  if (!scrollTo && location.hash !== '#' + name) history.replaceState(null, '', '#' + name);
  if (name === 'party') renderParty();
  if (scrollTo) document.querySelector(scrollTo)?.scrollIntoView({ block: 'start' });
  else window.scrollTo(0, 0);
}
function routeFromHash() {
  const hash = location.hash.slice(1);
  const target = hash && !VIEWS.includes(hash) ? document.getElementById(hash) : null;
  if (VIEWS.includes(hash)) showView(hash);
  else if (target && $('#view-drinks').contains(target))
    showView('drinks', { scrollTo: '#' + hash });
  else showView('drinks');
}
window.addEventListener('hashchange', routeFromHash);

sidePanel({
  layout: '#collection-layout',
  panel: '#filters-panel',
  toggles: '[data-toggle-filters]',
  key: 'drinker-filters-open',
  defaultOpen: () => true,
});
const addPanel = sidePanel({
  layout: '#bar-workspace',
  panel: '#add-panel',
  toggles: '[data-toggle-add]',
  key: 'drinker-add-open',
  // Open the first time, while there's nothing on the shelf yet.
  defaultOpen: () => pantry.size === 0,
});
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-open-add]')) addPanel.set(true, { focus: true });
});
initializeNotebook();
initializeMixing();
initializeBarView();
initializeCreations();
initializeUpdates();
initializeOffline();
initializeParty();
initializeJournal();
initializeAutoBackup();
rebuildControls();
render();
routeFromHash();
try {
  // Older browser builds kept a full catalog copy here; the desktop app caches it on disk instead.
  localStorage.removeItem('drinker-catalog-v1');
} catch {}
$('#retry-catalog').onclick = () => loadCatalog({ force: true });
loadCatalog();
try {
  const notice = sessionStorage.getItem(RESTORE_NOTICE_KEY);
  if (notice) {
    sessionStorage.removeItem(RESTORE_NOTICE_KEY);
    setTimeout(() => showToast(notice), 300);
  }
} catch {}
