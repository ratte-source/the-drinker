const fs = require('node:fs');

const FIRST_CHECK_MS = 15 * 1000;
const CHECK_EVERY_MS = 6 * 60 * 60 * 1000;

/**
 * Updates from GitHub Releases through electron-updater. Only packaged builds update; a
 * development run reports 'unsupported'. New versions download in the background and install
 * when the app quits, or straight away when the user chooses Restart.
 *
 * `onState` receives { status, version?, percent?, message?, auto, current }, where status is
 * one of: unsupported, idle, checking, latest, downloading, ready, error.
 */
function createUpdater({ app, prefsFile, onState }) {
  const supported = app.isPackaged && !process.env.DRINKER_DISABLE_UPDATES;
  let state = { status: supported ? 'idle' : 'unsupported' };
  let auto = readAuto();
  let timer = null;
  let updater = null;

  function readAuto() {
    try {
      return JSON.parse(fs.readFileSync(prefsFile, 'utf8')).autoUpdate !== false;
    } catch {
      return true;
    }
  }
  function writeAuto(value) {
    try {
      fs.writeFileSync(prefsFile, JSON.stringify({ autoUpdate: value }));
    } catch {
      /* The choice still applies for this session. */
    }
  }
  const snapshot = () => ({ ...state, auto, current: app.getVersion() });
  function set(next) {
    state = next;
    onState(snapshot());
  }

  function load() {
    if (updater || !supported) return updater;
    ({ autoUpdater: updater } = require('electron-updater'));
    updater.autoDownload = true;
    updater.autoInstallOnAppQuit = true;
    updater.logger = null;
    updater.on('checking-for-update', () => set({ status: 'checking' }));
    updater.on('update-not-available', () => set({ status: 'latest' }));
    updater.on('update-available', (info) =>
      set({ status: 'downloading', version: info.version, percent: 0 }),
    );
    updater.on('download-progress', (p) =>
      set({ ...state, status: 'downloading', percent: Math.round(p.percent) }),
    );
    updater.on('update-downloaded', (info) => set({ status: 'ready', version: info.version }));
    updater.on('error', () =>
      set({ status: 'error', message: 'Could not check for updates. Try again later.' }),
    );
    return updater;
  }

  async function check() {
    if (!load() || state.status === 'downloading' || state.status === 'ready') return snapshot();
    try {
      await updater.checkForUpdates();
    } catch {
      set({ status: 'error', message: 'Could not check for updates. Try again later.' });
    }
    return snapshot();
  }

  function schedule() {
    clearInterval(timer);
    timer = null;
    if (!supported || !auto) return;
    setTimeout(check, FIRST_CHECK_MS).unref?.();
    timer = setInterval(check, CHECK_EVERY_MS);
    timer.unref?.();
  }

  return {
    start: schedule,
    check,
    state: snapshot,
    setAuto(value) {
      auto = Boolean(value);
      writeAuto(auto);
      if (auto) schedule();
      else {
        clearInterval(timer);
        timer = null;
      }
      return snapshot();
    },
    install() {
      if (state.status !== 'ready') return false;
      // Silent install, then reopen the app.
      setImmediate(() => updater.quitAndInstall(true, true));
      return true;
    },
  };
}

module.exports = { createUpdater };
