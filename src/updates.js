/* App updates: the Settings section and the "Restart to update" button in the header. */

let updateState = null;

function describeUpdate(s) {
  const current = `You have version ${s.current}.`;
  switch (s.status) {
    case 'unsupported':
      return `${current} Updates are only available in the installed app.`;
    case 'checking':
      return `${current} Checking for updates…`;
    case 'latest':
      return `${current} It's the latest version.`;
    case 'downloading':
      return `${current} Downloading version ${s.version}… ${s.percent ?? 0}%`;
    case 'ready':
      return `Version ${s.version} is ready. It installs when you quit, or restart now.`;
    case 'error':
      return `${current} ${s.message}`;
    default:
      return current;
  }
}
function renderUpdate(s) {
  updateState = s;
  $('#update-status').textContent = describeUpdate(s);
  $('#auto-update').checked = s.auto;
  const unsupported = s.status === 'unsupported';
  $('#auto-update').disabled = unsupported;
  $('#check-updates').disabled =
    unsupported || ['checking', 'downloading', 'ready'].includes(s.status);
  $('#install-update').hidden = s.status !== 'ready';
  $('#update-ready').hidden = s.status !== 'ready';
  if (s.status === 'ready') $('#update-ready').title = `Version ${s.version} is ready to install`;
}
async function restartToUpdate() {
  if (!(await window.drinker.installUpdate()))
    showToast('The update is not ready yet. Try again in a moment.');
}
function initializeUpdates() {
  if (!window.drinker?.updateState) return;
  window.drinker.onUpdateState((s) => {
    const wasReady = updateState?.status === 'ready';
    renderUpdate(s);
    if (s.status === 'ready' && !wasReady)
      showToast(`Version ${s.version} downloaded. It installs when you quit.`);
  });
  window.drinker.updateState().then(renderUpdate);
  $('#check-updates').onclick = async () => renderUpdate(await window.drinker.checkForUpdates());
  $('#auto-update').onchange = async (e) =>
    renderUpdate(await window.drinker.setAutoUpdate(e.target.checked));
  $('#install-update').onclick = restartToUpdate;
  $('#update-ready').onclick = restartToUpdate;
}
