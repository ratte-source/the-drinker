/* Collapsible side panels (the Drinks filters, Add to your bar). On wide windows a panel opens
   beside the content and pushes it over; on narrow ones it slides over the page as a drawer.
   Shares state with the other page scripts (one global scope). */

const narrowWindow = matchMedia('(max-width: 900px)');
const sidePanels = [];

/**
 * Wires up one panel. `layout` gets the `open` class (the CSS animates the column), `panel` is
 * made inert while closed, and every element in `toggles` opens or closes it.
 */
function sidePanel({ layout, panel, toggles, key, defaultOpen }) {
  const p = { layout: $(layout), panel: $(panel), toggles, key, open: false };
  const stored = readStore(key, null);
  p.set = (open, { remember = true, focus = false } = {}) => {
    p.open = open;
    p.layout.classList.toggle('open', open);
    p.panel.inert = !open;
    p.panel.setAttribute('aria-hidden', String(!open));
    for (const t of document.querySelectorAll(toggles)) t.setAttribute('aria-expanded', open);
    document.body.classList.toggle(
      'drawer-open',
      narrowWindow.matches && sidePanels.some((x) => x.open),
    );
    // Only wide windows remember the choice; on a narrow one the drawer always starts closed.
    if (remember && !narrowWindow.matches) store(key, open);
    if (focus && open)
      (
        p.panel.querySelector('input[type="search"], select') ?? p.panel.querySelector('button')
      )?.focus({ preventScroll: true });
  };
  document.addEventListener('click', (e) => {
    if (e.target.closest(toggles)) p.set(!p.open, { focus: true });
  });
  p.panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && narrowWindow.matches) {
      p.set(false);
      [...document.querySelectorAll(toggles)].find((t) => !p.panel.contains(t))?.focus();
    }
  });
  p.set(narrowWindow.matches ? false : typeof stored === 'boolean' ? stored : defaultOpen(), {
    remember: false,
  });
  sidePanels.push(p);
  return p;
}

// Leaving a section, tapping outside a drawer, or narrowing the window closes the drawers.
function closeDrawers() {
  if (!narrowWindow.matches) return;
  for (const p of sidePanels) if (p.open) p.set(false, { remember: false });
}
$('#drawer-backdrop').addEventListener('click', closeDrawers);
narrowWindow.addEventListener('change', () => {
  for (const p of sidePanels)
    p.set(narrowWindow.matches ? false : readStore(p.key, true) !== false, { remember: false });
});
