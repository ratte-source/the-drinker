/* Settings: the API key, and backup and restore. */
// API key settings. The key is verified and stored by the desktop app; the page never reads it back.
async function refreshKeyStatus() {
  const status = window.drinker
    ? await window.drinker.keyStatus()
    : { hasKey: false, encrypted: false };
  $('#key-current').textContent = status.hasKey
    ? `A key is saved on this computer${status.encrypted ? ', encrypted by your operating system' : ' (your system offers no encryption, so it is stored as plain text)'}.`
    : 'No key saved. The Drinker shows its starter recipes until you add one.';
  $('#remove-key').hidden = !status.hasKey;
  return status;
}
async function openSettings() {
  $('#key-message').textContent = '';
  $('#api-key').value = '';
  resetDataSettings();
  $('#settings').showModal();
  await refreshKeyStatus();
  $('#api-key').focus();
}
$('#open-settings').onclick = openSettings;
$('#connect-catalog').onclick = openSettings;
$('#close-settings').onclick = () => $('#settings').close();
$('#settings').addEventListener('click', (e) => {
  if (e.target === $('#settings')) {
    const r = e.target.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      $('#settings').close();
  }
});
$('#key-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const key = $('#api-key').value.trim();
  if (!key) {
    $('#key-message').textContent = 'Enter your API key first.';
    return;
  }
  if (!window.drinker) return;
  const button = $('#save-key');
  button.disabled = true;
  $('#key-message').textContent = 'Checking your key with TheCocktailDB…';
  try {
    const result = await window.drinker.setApiKey(key);
    if (!result.ok) {
      $('#key-message').textContent = result.message;
      return;
    }
    $('#api-key').value = '';
    $('#settings').close();
    showToast('API key saved. Importing recipes…');
    await loadCatalog({ force: true });
    refreshOffline();
  } finally {
    button.disabled = false;
  }
});
$('#remove-key').onclick = async () => {
  if (!window.drinker) return;
  await window.drinker.clearApiKey();
  await refreshKeyStatus();
  $('#key-message').textContent = 'Key removed. Imported recipes and photos are hidden.';
  await loadCatalog();
};

// Backup and restore. A restore replaces the stored data, keeps the previous data for one undo,
// and reloads the window so every view starts from the restored data.
const PRE_RESTORE_KEY = 'drinker-pre-restore-v1';
const RESTORE_NOTICE_KEY = 'drinker-restore-notice';
let pendingRestore = null;
function setDataMessage(message, error = false) {
  $('#data-message').textContent = message;
  $('#data-message').classList.toggle('error', error);
}
function resetDataSettings() {
  pendingRestore = null;
  $('#restore-preview').hidden = true;
  setDataMessage('');
  $('#undo-restore').hidden = !readStore(PRE_RESTORE_KEY, null);
}
function describe(data) {
  const s = Backup.summarize(data);
  return [
    plural(s.saved, 'favorite'),
    plural(s.bar, 'item') + ' on the shelf',
    `notes on ${plural(s.notes, 'drink')}`,
    plural(s.versions, 'recipe version'),
    plural(s.customDrinks, 'drink') + ' of your own',
    plural(s.customIngredients, 'bar item') + ' of your own',
    plural(s.party, 'drink') + ' in your party plan',
    plural(s.log, 'tasting log entry', 'tasting log entries'),
    plural(s.bottles, 'bottle') + ' with details',
  ].join(', ');
}
function replaceData(data, notice) {
  const before = Backup.collect(localStorage);
  Backup.apply(localStorage, data);
  try {
    localStorage.setItem(PRE_RESTORE_KEY, JSON.stringify(before));
    sessionStorage.setItem(RESTORE_NOTICE_KEY, notice);
  } catch {
    /* The restore itself succeeded; only the undo copy could not be kept. */
  }
  location.reload();
}
$('#export-data').onclick = async () => {
  if (!window.drinker) return;
  const backup = Backup.collect(localStorage);
  setDataMessage('');
  const result = await window.drinker.saveBackup(JSON.stringify(backup, null, 2));
  if (result.ok) setDataMessage(`Saved ${result.name}: ${describe(backup.data)}.`);
  else if (!result.canceled) setDataMessage(result.message, true);
};
$('#import-data').onclick = async () => {
  if (!window.drinker) return;
  resetDataSettings();
  const file = await window.drinker.openBackup();
  if (!file.ok) {
    if (!file.canceled) setDataMessage(file.message, true);
    return;
  }
  try {
    pendingRestore = Backup.parse(file.text);
  } catch (error) {
    setDataMessage(error.message, true);
    return;
  }
  if (Backup.isEmpty(pendingRestore.data)) {
    pendingRestore = null;
    setDataMessage(`${file.name} has no favorites, bar items, notes or versions to restore.`, true);
    return;
  }
  const from =
    pendingRestore.source === 'browser'
      ? 'data copied from the browser version'
      : pendingRestore.exportedAt
        ? `a backup from ${new Date(pendingRestore.exportedAt).toLocaleString()}`
        : 'a backup';
  $('#restore-summary').textContent =
    `${file.name} is ${from}. It has ${describe(pendingRestore.data)}.`;
  $('#restore-preview').hidden = false;
  $('#confirm-restore').focus();
};
$('#cancel-restore').onclick = () => {
  resetDataSettings();
  $('#import-data').focus();
};
$('#confirm-restore').onclick = () => {
  if (!pendingRestore) return;
  try {
    replaceData(pendingRestore.data, 'Backup restored. Undo it from Settings if needed.');
  } catch (error) {
    setDataMessage(error.message, true);
  }
};
$('#undo-restore').onclick = () => {
  const before = readStore(PRE_RESTORE_KEY, null);
  if (!before) return;
  try {
    const { data } = Backup.parse(JSON.stringify(before));
    Backup.apply(localStorage, data);
    localStorage.removeItem(PRE_RESTORE_KEY);
    sessionStorage.setItem(RESTORE_NOTICE_KEY, 'Restore undone. Your previous data is back.');
    location.reload();
  } catch (error) {
    setDataMessage(error.message, true);
  }
};

// Automatic backups. The main process keeps the folder and schedule; the page supplies the data.
const backupText = () => JSON.stringify(Backup.collect(localStorage), null, 2);
function shortPath(folder) {
  const parts = folder.split(/[\\/]/).filter(Boolean);
  return parts.length > 3 ? '…\\' + parts.slice(-2).join('\\') : folder;
}
function renderAutoBackup(state, message, isError = false) {
  $('#auto-backup-every').value = state.every;
  $('#auto-backup-folder').textContent = state.folder ? 'Change folder…' : 'Choose folder…';
  $('#auto-backup-now').disabled = !state.folder;
  $('#auto-backup-show').disabled = !state.folder;
  const where = state.folder
    ? `Saving to ${shortPath(state.folder)}.`
    : 'Choose a folder to turn on automatic backups.';
  const last = state.last
    ? ` Last backup ${new Date(state.last).toLocaleString()}.`
    : state.folder
      ? ' No backups yet.'
      : '';
  $('#auto-backup-folder').title = state.folder ?? '';
  const status = $('#auto-backup-status');
  status.textContent = message ?? (state.error || where + last);
  status.classList.toggle('error', isError || Boolean(!message && state.error));
}
async function refreshAutoBackup(message, isError) {
  if (!window.drinker?.autoBackupState) return;
  renderAutoBackup(await window.drinker.autoBackupState(), message, isError);
}
async function runScheduledBackup() {
  if (!window.drinker?.runAutoBackup) return;
  const result = await window.drinker.runAutoBackup(backupText(), false);
  if (result.ok || result.message) refreshAutoBackup();
}
function initializeAutoBackup() {
  if (!window.drinker?.autoBackupState) {
    $('#auto-backup-every').closest('section').querySelector('.settings-subhead').hidden = true;
    return;
  }
  $('#auto-backup-every').onchange = async (e) => {
    const state = await window.drinker.setAutoBackupEvery(e.target.value);
    if (state.every !== 'off' && !state.folder) {
      renderAutoBackup(state, 'Now choose a folder for the backups.');
      $('#auto-backup-folder').focus();
      return;
    }
    renderAutoBackup(state);
    runScheduledBackup();
  };
  $('#auto-backup-folder').onclick = async () => {
    const state = await window.drinker.chooseAutoBackupFolder();
    renderAutoBackup(state);
    runScheduledBackup();
  };
  $('#auto-backup-now').onclick = async () => {
    const result = await window.drinker.runAutoBackup(backupText(), true);
    refreshAutoBackup(result.ok ? `Saved ${result.name}.` : result.message, !result.ok);
  };
  $('#auto-backup-show').onclick = () => window.drinker.showAutoBackupFolder();
  refreshAutoBackup();
  setTimeout(runScheduledBackup, 30 * 1000);
  setInterval(runScheduledBackup, 60 * 60 * 1000);
}
