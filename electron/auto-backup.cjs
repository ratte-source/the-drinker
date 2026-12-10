/* Automatic backups: writes the page's backup JSON to a folder the user chose, daily or weekly,
   and keeps only the newest few. Only files this feature named are ever deleted. */
const fs = require('node:fs/promises');
const path = require('node:path');

const KEEP = 10;
const HOUR = 60 * 60 * 1000;
const PERIODS = { daily: 24 * HOUR, weekly: 7 * 24 * HOUR };
const NAME = /^The Drinker auto-backup \d{4}-\d{2}-\d{2} \d{4}\.json$/;
const MAX_BYTES = 5 * 1024 * 1024;

const pad = (n) => String(n).padStart(2, '0');
function fileName(date) {
  return `The Drinker auto-backup ${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}${pad(date.getMinutes())}.json`;
}

function createAutoBackup({ settingsFile }) {
  let settings = { folder: null, every: 'off', last: null, lastName: null, error: null };
  let loaded = false;

  async function load() {
    if (loaded) return settings;
    loaded = true;
    try {
      const raw = JSON.parse(await fs.readFile(settingsFile, 'utf8'));
      settings = {
        folder: typeof raw.folder === 'string' && path.isAbsolute(raw.folder) ? raw.folder : null,
        every: raw.every in PERIODS ? raw.every : 'off',
        last: Number.isFinite(raw.last) ? raw.last : null,
        lastName: typeof raw.lastName === 'string' ? raw.lastName : null,
        error: null,
      };
    } catch {
      /* No settings yet. */
    }
    return settings;
  }
  async function save(next) {
    settings = { ...settings, ...next };
    const { error, ...stored } = settings;
    await fs.mkdir(path.dirname(settingsFile), { recursive: true });
    await fs.writeFile(settingsFile, JSON.stringify(stored));
    return settings;
  }

  /** Whether a scheduled backup should run now. Allows an hour's slack so "daily" stays daily. */
  async function due(now = Date.now()) {
    const s = await load();
    if (s.every === 'off' || !s.folder) return false;
    return !s.last || now - s.last >= PERIODS[s.every] - HOUR;
  }

  /** Deletes all but the newest KEEP auto-backups in the folder. */
  async function prune(folder) {
    const names = (await fs.readdir(folder))
      .filter((n) => NAME.test(n))
      .sort()
      .reverse();
    for (const name of names.slice(KEEP)) await fs.rm(path.join(folder, name), { force: true });
  }

  /** Writes a backup now (when due, or always with `force`). */
  async function run(text, { force = false, now = new Date() } = {}) {
    const s = await load();
    if (!s.folder) return { ok: false, message: 'Choose a folder for automatic backups first.' };
    if (!force && !(await due(now.getTime()))) return { ok: false, skipped: true };
    if (typeof text !== 'string' || Buffer.byteLength(text) > MAX_BYTES)
      return { ok: false, message: 'This backup is too large to save.' };
    const name = fileName(now);
    const file = path.join(s.folder, name);
    try {
      await fs.writeFile(file + '.tmp', text, 'utf8');
      await fs.rename(file + '.tmp', file);
      await prune(s.folder);
      await save({ last: now.getTime(), lastName: name, error: null });
      return { ok: true, name };
    } catch {
      await fs.rm(file + '.tmp', { force: true }).catch(() => {});
      settings.error = 'The last automatic backup could not be written. Check the folder.';
      return { ok: false, message: settings.error };
    }
  }

  return {
    state: async () => ({ ...(await load()), keep: KEEP }),
    setFolder: async (folder) => {
      await load();
      return save({ folder: path.isAbsolute(folder ?? '') ? folder : null, error: null });
    },
    setEvery: async (every) => {
      await load();
      return save({ every: every in PERIODS ? every : 'off' });
    },
    due,
    run,
  };
}

module.exports = { createAutoBackup, fileName, KEEP };
