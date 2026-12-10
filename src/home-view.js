/* The top of the Drinks view: what you can make tonight, what's one bottle away, and your
   favorites. Shares state with the other page scripts (one global scope). */

const HOME_ROW = 10;

function homeTile(d, note) {
  return `<button class="home-tile" data-open="${escapeHtml(d.id)}">${art(d)}<span class="home-tile-text"><strong>${escapeHtml(d.name)}</strong><small>${escapeHtml(note)}</small></span></button>`;
}
function homeRow(id, title, items, more) {
  if (!items.length) return '';
  return `<section class="home-row" aria-labelledby="home-${id}"><div class="home-row-head"><h2 id="home-${id}">${title}</h2>${more ?? ''}</div><div class="home-strip">${items.join('')}</div></section>`;
}
const byLiking = (a, b) =>
  (statsFor(b.id)?.rating ?? 0) - (statsFor(a.id)?.rating ?? 0) ||
  (statsFor(b.id)?.count ?? 0) - (statsFor(a.id)?.count ?? 0) ||
  (saved.has(b.id) ? 1 : 0) - (saved.has(a.id) ? 1 : 0) ||
  a.name.localeCompare(b.name);
const seeAll = (mode, count) =>
  `<button class="link-button" data-home-show="${mode}">See all ${count} ↓</button>`;

function renderHome() {
  const all = visibleDrinks().map(preferredDrink);
  const rows = [];
  let summary;
  if (pantry.size) {
    const ready = [];
    const oneAway = [];
    for (const d of all) {
      const a = availabilityOf(d);
      if (a.ready) ready.push([d, a]);
      else if (a.missing.length === 1) oneAway.push([d, a]);
    }
    ready.sort((x, y) => byLiking(x[0], y[0]));
    oneAway.sort((x, y) => byLiking(x[0], y[0]));
    summary = ready.length
      ? `You can make ${plural(ready.length, 'drink')} from your shelf${oneAway.length ? `, and ${oneAway.length} more ${oneAway.length === 1 ? 'is' : 'are'} one ingredient away` : ''}.`
      : `Nothing is ready from your shelf yet${oneAway.length ? `, but ${plural(oneAway.length, 'drink')} ${oneAway.length === 1 ? 'is' : 'are'} one ingredient away` : ''}.`;
    rows.push(
      homeRow(
        'ready',
        'Ready tonight',
        ready.slice(0, HOME_ROW).map(([d, a]) => {
          const s = statsFor(d.id);
          return homeTile(
            d,
            s?.rating
              ? `★ ${s.rating} · made ${s.count}×`
              : a.swapped.length
                ? 'With a swap'
                : d.ingredients
                    .slice(0, 3)
                    .map((i) => i[0])
                    .join(' · '),
          );
        }),
        ready.length > HOME_ROW ? seeAll('ready', ready.length) : '',
      ),
      homeRow(
        'one',
        'One ingredient away',
        oneAway.slice(0, HOME_ROW).map(([d, a]) => homeTile(d, 'Needs ' + a.missing[0])),
        oneAway.length > HOME_ROW ? seeAll('one', oneAway.length) : '',
      ),
    );
  } else {
    summary = 'Add what’s on your shelf to see what you can make tonight.';
    rows.push(
      `<a class="home-empty" href="#bar"><strong>Set up your bar ↗</strong><span>Tick off the bottles you have, and the drinks you can make show up here.</span></a>`,
    );
  }
  const favorites = all
    .filter((d) => saved.has(d.id) || statsFor(d.id)?.rating >= 4)
    .sort(byLiking)
    .slice(0, HOME_ROW);
  rows.push(
    homeRow(
      'favorites',
      'Your favorites',
      favorites.map((d) => {
        const s = statsFor(d.id);
        return homeTile(d, s?.rating ? `★ ${s.rating} · made ${s.count}×` : 'Saved');
      }),
    ),
  );
  $('#home-summary').textContent = summary;
  $('#home-rows').innerHTML = rows.join('');
  watchImages($('#home-rows'));
}

$('#home-rows').addEventListener('click', (e) => {
  const show = e.target.closest('[data-home-show]');
  if (!show) return;
  availabilityMode = show.dataset.homeShow;
  $('#availability').value = availabilityMode;
  render();
  $('#collection').scrollIntoView({
    behavior: motionPreference.matches ? 'instant' : 'smooth',
    block: 'start',
  });
});
