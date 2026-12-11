/* Themes. Loaded before the stylesheet's first paint (not deferred) so the saved theme applies
   without a flash, then wires the header switch once the page is ready. */
(function () {
  const THEMES = { neon: 'Neon', latte: 'Latte' };
  let theme = 'neon';
  try {
    const saved = JSON.parse(localStorage.getItem('drinker-theme'));
    // 0.9.0 called the light theme "Speakeasy".
    if (saved in THEMES) theme = saved;
    else if (saved === 'speakeasy') theme = 'latte';
  } catch {
    /* No saved theme. */
  }
  function apply() {
    document.documentElement.dataset.theme = theme;
    const button = document.getElementById('theme-toggle');
    if (!button) return;
    button.innerHTML = `<span class="theme-swatch" aria-hidden="true"></span><span class="theme-name">${THEMES[theme]}</span>`;
    button.setAttribute('aria-label', `Theme: ${THEMES[theme]}. Switch theme`);
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
  }
  apply();
  document.addEventListener('DOMContentLoaded', () => {
    apply();
    document.getElementById('theme-toggle').addEventListener('click', () => {
      theme = theme === 'neon' ? 'latte' : 'neon';
      try {
        localStorage.setItem('drinker-theme', JSON.stringify(theme));
      } catch {
        /* The theme still changes for this session. */
      }
      apply();
    });
  });
})();
