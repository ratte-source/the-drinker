/* Tasting log: "Made it" in each recipe, the log and suggestions in My creations.
   Shares state with the other page scripts (classic scripts share one global scope). */

const LOG_KEY = 'drinker-log-v1';
let tastingLog = Journal.sanitize(readStore(LOG_KEY, []));
let tastingStats = Journal.stats(tastingLog);
let logging = null; // The "Made it" form's draft while it is open.
let removedEntry = null;

const statsFor = (id) => tastingStats.get(id);
const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
const today = () => new Date().toISOString().slice(0, 10);
function formatDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: new Date(iso).getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
  });
}

function setLog(next) {
  const clean = Journal.sanitize(next);
  if (!commitList(LOG_KEY, clean)) return false;
  tastingLog = clean;
  tastingStats = Journal.stats(clean);
  return true;
}

/** Short summary for cards: "★ 4.5 · made 3×". */
function tastingBadge(id) {
  const s = statsFor(id);
  if (!s) return '';
  return `<div class="version-badge tasted">${s.rating ? `★ ${s.rating} · ` : ''}made ${s.count}×</div>`;
}

function madeItButton() {
  return '<button id="made-it" class="party-toggle">✓ Made it</button>';
}
function journalPanel() {
  const entries = tastingLog.filter((e) => e.drinkId === opened);
  const s = statsFor(opened);
  const form = logging
    ? `<form id="log-form" class="log-form"><fieldset class="star-input"><legend>How was it?</legend>${[
        1, 2, 3, 4, 5,
      ]
        .map(
          (n) =>
            `<button type="button" data-star="${n}" aria-pressed="${logging.rating >= n}" aria-label="${plural(n, 'star')}">${logging.rating >= n ? '★' : '☆'}</button>`,
        )
        .join(
          '',
        )}<button type="button" class="link-button" data-star="0">No rating</button></fieldset><div class="version-fields"><label>Date<input type="date" id="log-date" value="${logging.date}" max="${today()}" required></label><label>Note <small>Optional</small><input id="log-note" maxlength="500" value="${escapeHtml(logging.note)}" placeholder="A touch more lime next time"></label></div><div class="notebook-actions"><button class="primary-button" type="submit">Save to log</button><button type="button" id="cancel-log">Cancel</button></div></form>`
    : '';
  const list = entries
    .slice(0, 6)
    .map(
      (e) =>
        `<li><span class="log-date">${escapeHtml(formatDate(e.date))}</span><span class="log-stars" aria-label="${e.rating ? plural(e.rating, 'star') : 'Not rated'}">${e.rating ? stars(e.rating) : 'Not rated'}</span>${e.version ? `<small>${escapeHtml(e.version)}</small>` : ''}${e.note ? `<p>${escapeHtml(e.note)}</p>` : ''}<button class="remove-button" data-remove-log="${escapeHtml(e.id)}" aria-label="Remove this entry">×</button></li>`,
    )
    .join('');
  return `<section class="journal-panel" aria-labelledby="journal-title"><p class="eyebrow">YOUR TASTING LOG</p><h3 id="journal-title">${s ? `Made ${plural(s.count, 'time')}${s.rating ? ` · ★ ${s.rating}` : ''}` : 'Not made yet'}</h3>${form}${list ? `<ul class="log-list">${list}</ul>` : logging ? '' : '<p class="panel-help">Choose “Made it” after you mix it to rate it and keep a note.</p>'}${entries.length > 6 ? `<p class="panel-help">${plural(entries.length - 6, 'earlier entry', 'earlier entries')} in My creations.</p>` : ''}${removedEntry ? '<button id="undo-log" class="link-button">Undo removal</button>' : ''}</section>`;
}
function refreshJournalPanel() {
  const panel = $('#recipe-content .journal-panel');
  if (panel) panel.outerHTML = journalPanel();
}
function startLogging() {
  logging = { rating: 0, note: '', date: today() };
  refreshJournalPanel();
  $('#recipe-content .journal-panel').scrollIntoView({ block: 'nearest' });
  $('[data-star="1"]').focus();
}
function saveLogEntry() {
  const d = currentDrink();
  const date = $('#log-date').value || today();
  const entry = {
    id: crypto.randomUUID(),
    drinkId: opened,
    name: d.name,
    version: d.personalVersion ?? '',
    // Noon local time, so the day doesn't shift across time zones.
    date: new Date(date + 'T12:00:00').toISOString(),
    rating: logging.rating || null,
    note: $('#log-note').value,
  };
  if (!setLog([entry, ...tastingLog])) return;
  logging = null;
  removedEntry = null;
  render();
  refreshJournalPanel();
  showToast(
    entry.rating ? `Logged ${d.name}: ${plural(entry.rating, 'star')}.` : `Logged ${d.name}.`,
  );
}

// My creations: the log and suggestions.
function renderJournal() {
  const recent = tastingLog.slice(0, 30);
  $('#my-log').innerHTML = recent.length
    ? recent
        .map((e) => {
          const exists = drinks.some((d) => d.id === e.drinkId);
          return `<div class="creation-row"><div><strong>${e.rating ? `<span class="log-stars">${stars(e.rating)}</span> ` : ''}${escapeHtml(e.name)}${e.version ? ` · ${escapeHtml(e.version)}` : ''}</strong><span>${escapeHtml(formatDate(e.date))}${e.note ? ` · ${escapeHtml(e.note)}` : ''}</span></div>${exists ? `<button data-open="${escapeHtml(e.drinkId)}">Open ↗</button>` : ''}</div>`;
        })
        .join('') +
      (tastingLog.length > recent.length
        ? `<p class="creation-empty">And ${plural(tastingLog.length - recent.length, 'earlier entry', 'earlier entries')}.</p>`
        : '')
    : '<p class="creation-empty">Nothing logged yet. Open a recipe and choose “Made it” after you mix it.</p>';
  $('#my-log-count').textContent = tastingLog.length;
  const picks = Journal.suggestions(visibleDrinks().map(preferredDrink), tastingLog);
  $('#suggestions-section').hidden = !picks.length;
  $('#suggestions').innerHTML = picks
    .map(
      ({ drink, because }) =>
        `<div class="creation-row"><div><strong>${escapeHtml(drink.name)}</strong><span>Because you liked ${escapeHtml(because.name)} · ${escapeHtml(drink.description)}</span></div><button data-open="${escapeHtml(drink.id)}">Open ↗</button></div>`,
    )
    .join('');
}

function initializeJournal() {
  $('#recipe-content').addEventListener('click', (e) => {
    if (e.target.id === 'made-it') startLogging();
    if (e.target.id === 'log-from-mix') {
      endMixing();
      recipeContent();
      startLogging();
    }
    const star = e.target.closest('[data-star]');
    if (star && logging) {
      logging = {
        ...logging,
        rating: Number(star.dataset.star),
        note: $('#log-note').value,
        date: $('#log-date').value,
      };
      refreshJournalPanel();
      $(`[data-star="${star.dataset.star}"]`).focus();
    }
    if (e.target.id === 'cancel-log') {
      logging = null;
      refreshJournalPanel();
      $('#made-it').focus();
    }
    const remove = e.target.closest('[data-remove-log]');
    if (remove) {
      const entry = tastingLog.find((x) => x.id === remove.dataset.removeLog);
      if (entry && setLog(tastingLog.filter((x) => x !== entry))) {
        removedEntry = entry;
        render();
        refreshJournalPanel();
        $('#undo-log')?.focus();
      }
    }
    if (e.target.id === 'undo-log' && removedEntry) {
      if (setLog([removedEntry, ...tastingLog])) removedEntry = null;
      render();
      refreshJournalPanel();
    }
  });
  $('#recipe-content').addEventListener('submit', (e) => {
    if (e.target.id !== 'log-form') return;
    e.preventDefault();
    saveLogEntry();
  });
  $('#recipe').addEventListener('close', () => {
    logging = null;
    removedEntry = null;
  });
}
