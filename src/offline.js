/* Offline recipes and photos: the Settings section. Recipes are saved by the desktop app when
   imported; photos are saved as they are shown, or all at once from here. */

let photoJob = false;

const megabytes = (bytes) => (bytes < 1e6 ? '<1 MB' : `${Math.round(bytes / 1e6)} MB`);
function formatDay(iso) {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

async function refreshOffline() {
  if (!window.drinker?.offlineStatus) return;
  const { recipes, photos } = await window.drinker.offlineStatus();
  $('#offline-recipes').textContent = recipes
    ? `${plural(recipes.count, 'recipe')} saved on this computer, updated ${formatDay(recipes.updatedAt)}. They refresh weekly.`
    : 'Add your API key to import and save the collection.';
  $('#refresh-recipes').disabled = !recipes;
  photoJob = photos.downloading;
  renderPhotoStatus(photos);
}
function renderPhotoStatus(photos) {
  const complete = photos.total > 0 && photos.saved >= photos.total;
  if (!photoJob)
    $('#offline-photos').textContent = photos.total
      ? `${photos.saved} of ${plural(photos.total, 'photo')} saved (${megabytes(photos.bytes)}).${complete ? ' Everything works offline.' : ''}`
      : '';
  $('#download-photos').hidden = photoJob || complete || !photos.total;
  $('#download-photos').textContent = photos.saved
    ? `Download the other ${photos.total - photos.saved}`
    : `Download all ${photos.total} photos (about ${megabytes(photos.total * 25000)})`;
  $('#cancel-photos').hidden = !photoJob;
  $('#clear-photos').hidden = photoJob || !photos.saved;
  $('#photo-progress').hidden = !photoJob;
}
function showPhotoProgress({ done, total, failed }) {
  $('#photo-progress').max = Math.max(1, total);
  $('#photo-progress').value = done;
  $('#offline-photos').textContent =
    `Downloading photos… ${done} of ${total}${failed ? ` (${failed} unavailable)` : ''}`;
}

async function downloadPhotos() {
  photoJob = true;
  renderPhotoStatus({ total: 1, saved: 0, bytes: 0 });
  const result = await window.drinker.downloadPhotos();
  photoJob = false;
  await refreshOffline();
  if (!result.ok) $('#offline-photos').textContent = result.message;
  else if (result.stopped) showToast('Stopped downloading photos.');
  else
    showToast(
      result.failed
        ? `Photos downloaded. ${plural(result.failed, 'photo')} couldn't be fetched; they'll be tried again when shown.`
        : 'All photos are saved for offline use.',
    );
}

function initializeOffline() {
  if (!window.drinker?.offlineStatus) return;
  window.drinker.onPhotoProgress(showPhotoProgress);
  $('#download-photos').onclick = downloadPhotos;
  $('#cancel-photos').onclick = () => window.drinker.cancelPhotos();
  $('#clear-photos').onclick = async () => {
    renderPhotoStatus(await window.drinker.clearPhotos());
    showToast('Deleted saved photos. They download again as you view recipes.');
  };
  $('#refresh-recipes').onclick = async () => {
    $('#refresh-recipes').disabled = true;
    $('#offline-recipes').textContent = 'Updating recipes from TheCocktailDB…';
    await loadCatalog({ force: true });
    await refreshOffline();
  };
  $('#open-settings').addEventListener('click', refreshOffline);
}
