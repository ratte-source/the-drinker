/* Mixing mode and recipe scaling. */
// Bar-side mode (a narrow window at the screen's edge) and keep-awake apply only while mixing.
let barSide = false;
let stayOnTop = readStore('drinker-stay-on-top', true) !== false;
let keepScreenOn = readStore('drinker-keep-awake', true) !== false;
function startMixing() {
  mixing = true;
  mixDrink = currentDrink();
  mixChecked.clear();
  stepChecked.clear();
  $('#recipe').classList.add('mixing');
  if (keepScreenOn) window.drinker?.keepAwake(true);
  renderMix();
  $('#mix-title').focus();
}
function endMixing() {
  const was = mixing;
  mixing = false;
  $('#recipe').classList.remove('mixing');
  if (!was) return;
  window.drinker?.keepAwake(false);
  if (barSide) setBarSide(false);
}
function setBarSide(on) {
  barSide = on;
  document.body.classList.toggle('barside', on);
  window.drinker?.setBarSide(on, stayOnTop);
}
function barSideControls() {
  if (!window.drinker?.setBarSide) return '';
  return `<div class="barside-controls"><button id="toggle-barside" aria-pressed="${barSide}">${barSide ? '⤢ Full window' : '⇥ Bar-side mode'}</button>${barSide ? `<label><input type="checkbox" id="stay-on-top" ${stayOnTop ? 'checked' : ''}> Stay on top</label>` : ''}<label><input type="checkbox" id="keep-awake" ${keepScreenOn ? 'checked' : ''}> Keep screen on</label></div>`;
}
function initializeMixing() {
  $('#availability').onchange = (e) => {
    availabilityMode = e.target.value;
    render();
  };
  $('#allow-swaps').onchange = (e) => {
    allowSwaps = e.target.checked;
    store('drinker-allow-swaps', allowSwaps);
    renderBar();
    render();
  };
  $('#ignore-garnishes').onchange = (e) => {
    ignoreGarnishes = e.target.checked;
    store('drinker-ignore-garnishes', ignoreGarnishes);
    renderBar();
    render();
  };
  $('#recipe-content').addEventListener('click', (e) => {
    if (e.target.id === 'start-mixing') startMixing();
    if (e.target.id === 'toggle-barside') {
      setBarSide(!barSide);
      renderMix();
      $('#toggle-barside').focus();
    }
    if (e.target.id === 'exit-mixing') {
      endMixing();
      recipeContent();
      $('#start-mixing').focus();
    }
    if (e.target.id === 'reset-mix') {
      mixChecked.clear();
      stepChecked.clear();
      renderMix();
      $('#reset-mix').focus();
    }
  });
  $('#recipe-content').addEventListener('change', (e) => {
    if (e.target.id === 'recipe-servings') {
      servings = Number(e.target.value);
      recipeContent();
      $('#recipe-servings').focus();
    }
    if (e.target.id === 'recipe-units') {
      units = e.target.value;
      $('#units').value = units;
      store('drinker-units', units);
      recipeContent();
      $('#recipe-units').focus();
    }
    if (e.target.id === 'mix-servings') {
      servings = Number(e.target.value);
      mixChecked.clear();
      stepChecked.clear();
      renderMix();
      $('#mix-servings').focus();
    }
    if (e.target.id === 'mix-units') {
      units = e.target.value;
      $('#units').value = units;
      store('drinker-units', units);
      renderMix();
      $('#mix-units').focus();
    }
    if (e.target.id === 'stay-on-top') {
      stayOnTop = e.target.checked;
      store('drinker-stay-on-top', stayOnTop);
      window.drinker?.setBarSide(true, stayOnTop);
    }
    if (e.target.id === 'keep-awake') {
      keepScreenOn = e.target.checked;
      store('drinker-keep-awake', keepScreenOn);
      window.drinker?.keepAwake(keepScreenOn);
    }
    if (e.target.matches('[data-mix-ingredient]')) {
      const n = Number(e.target.dataset.mixIngredient);
      e.target.checked ? mixChecked.add(n) : mixChecked.delete(n);
      updateMixProgress();
    }
    if (e.target.matches('[data-mix-step]')) {
      const n = Number(e.target.dataset.mixStep);
      e.target.checked ? stepChecked.add(n) : stepChecked.delete(n);
      updateMixProgress();
    }
  });
  $('#recipe').addEventListener('close', () => {
    endMixing();
    mixDrink = null;
  });
}
function scalingControls(prefix, mix = false) {
  return `<div class="mix-controls recipe-scaling"><label>Servings <select id="${prefix}-servings">${[0.5, ...Array.from({ length: 12 }, (_, n) => n + 1)].map((n) => `<option value="${n}" ${n === servings ? 'selected' : ''}>${n === 0.5 ? '½' : n}</option>`).join('')}</select></label><label>Measures <select id="${prefix}-units"><option value="oz" ${units === 'oz' ? 'selected' : ''}>oz</option><option value="ml" ${units === 'ml' ? 'selected' : ''}>ml</option></select></label>${mix ? '<button id="reset-mix">Reset checklist</button>' : ''}</div>`;
}
function scalingNote() {
  return `${servings !== 1 ? 'Quantities are totals for ' + servings + ' servings. Prepare in batches that fit your equipment. ' : ''}Descriptive or ranged measures remain per serving. Instructions stay as written. 1 oz ≈ 30 ml.`;
}
function scaledAmount(i) {
  return Catalog.measure(i, units, servings);
}
function renderMix() {
  const d = mixDrink;
  if (!d) return;
  const steps = Bar.steps(d.steps);
  $('#recipe-content').innerHTML =
    `<div class="mix-top"><p class="eyebrow">THE MIXING SESSION</p><button id="exit-mixing">← Recipe details</button></div>${barSideControls()}<h2 id="recipe-title">${escapeHtml(d.name)}</h2><h3 id="mix-title" tabindex="-1">Make it, step by step</h3>${d.personalVersion ? `<p class="version-badge">★ Your version: ${escapeHtml(d.personalVersion)}</p>` : ''}${entryFor(d.id).notes ? `<aside class="mix-personal-note"><strong>Your notes</strong><p>${escapeHtml(entryFor(d.id).notes)}</p></aside>` : ''}${scalingControls('mix', true)}<p class="mix-note">${escapeHtml(d.glass)} · ${escapeHtml(d.method)} · ${scalingNote()} Check items as you gather and prepare.</p>${recipeAvailability(d)}<p id="mix-progress" role="status" aria-live="polite"></p><div class="mix-columns"><section><h3>01 / Gather your ingredients</h3><div class="mix-list">${d.ingredients.map((i, n) => `<label><input type="checkbox" data-mix-ingredient="${n}" ${mixChecked.has(n) ? 'checked' : ''}><span><strong>${escapeHtml(scaledAmount(i))}</strong> ${escapeHtml(i[0])}${ignoreGarnishes && Bar.optional(i) ? '<small>Optional garnish</small>' : ''}</span></label>`).join('')}</div></section><section><h3>02 / Bring it together</h3><div class="mix-list">${steps.map((step, n) => `<label><input type="checkbox" data-mix-step="${n}" ${stepChecked.has(n) ? 'checked' : ''}><span>${escapeHtml(step)}</span></label>`).join('')}</div></section></div><p class="recipe-note">${d.personalVersion ? 'Your version, adapted from ' + (d.source ? 'TheCocktailDB.' : 'the built-in starter recipe.') : d.source ? 'Recipe via TheCocktailDB.' : d.custom ? 'Your own recipe.' : 'Built-in starter recipe.'} Checklists reset when you close this recipe. Changing servings resets both checklists.</p>`;
  updateMixProgress();
}
function updateMixProgress() {
  const total = mixDrink.ingredients.length + Bar.steps(mixDrink.steps).length;
  const done = mixChecked.size + stepChecked.size;
  $('#mix-progress').style.setProperty('--progress', Math.round((done / total) * 100) + '%');
  $('#mix-progress').innerHTML =
    done === total
      ? '✓ Nicely done. Your cocktail is ready. <button id="log-from-mix" class="link-button">Log it and rate it</button>'
      : `${done} of ${total} items complete`;
}
