const {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  nativeImage,
  net,
  powerSaveBlocker,
  screen,
  protocol,
  safeStorage,
  session,
  shell,
} = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { createCatalogService, verifyKey } = require('./catalog-service.cjs');
const { createKeyStore } = require('./key-store.cjs');
const { createUpdater } = require('./updater.cjs');
const { createPhotoCache } = require('./photo-cache.cjs');

const APP_ORIGIN = 'app://drinker';
const SRC_DIR = path.join(__dirname, '..', 'src');
const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
const MAX_PHOTO_BYTES = 25 * 1024 * 1024;
const { createAutoBackup } = require('./auto-backup.cjs');
let autoBackup;
const isDrinkId = (id) => typeof id === 'string' && /^custom-[a-z0-9-]{1,64}$/i.test(id);
let creationsDir;
const BACKUP_FILTERS = [{ name: 'The Drinker backup', extensions: ['json'] }];
const PROVIDER_URLS = ['https://www.thecocktaildb.com/*', 'https://thecocktaildb.com/*'];

// A fixed custom origin keeps localStorage (favorites, bar, notes) stable across dev and packaged builds.
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

// Lets tests and development runs use a throwaway profile instead of the real one.
if (process.env.DRINKER_USER_DATA) app.setPath('userData', process.env.DRINKER_USER_DATA);

if (!app.requestSingleInstanceLock()) app.quit();

let mainWindow = null;
// The window's size before bar-side mode shrank it, so it can go back (and be remembered).
let normalBounds = null;
let wasMaximized = false;

// Window size, position and maximized state are remembered between runs.
const DEFAULT_SIZE = { width: 1280, height: 860 };
const windowStateFile = () => path.join(app.getPath('userData'), 'window-state.json');
function readWindowState() {
  try {
    const s = JSON.parse(require('node:fs').readFileSync(windowStateFile(), 'utf8'));
    const n = (v) => Number.isInteger(v) && Math.abs(v) < 100000;
    if (![s.x, s.y, s.width, s.height].every(n) || s.width < 380 || s.height < 560) return null;
    // Only reuse a position that is still mostly on a connected screen.
    const visible = screen.getAllDisplays().some(({ workArea: a }) => {
      const w = Math.min(s.x + s.width, a.x + a.width) - Math.max(s.x, a.x);
      const h = Math.min(s.y + s.height, a.y + a.height) - Math.max(s.y, a.y);
      return w >= 200 && h >= 150;
    });
    const size = { width: s.width, height: s.height };
    return {
      bounds: visible ? { ...size, x: s.x, y: s.y } : size,
      maximized: s.maximized === true,
    };
  } catch {
    return null;
  }
}
function saveWindowState() {
  if (!mainWindow) return;
  const bounds = normalBounds ?? mainWindow.getNormalBounds();
  const maximized = normalBounds ? wasMaximized : mainWindow.isMaximized();
  try {
    require('node:fs').writeFileSync(windowStateFile(), JSON.stringify({ ...bounds, maximized }));
  } catch {
    /* Not worth failing a close over. */
  }
}
let keyStore;
let catalog;
let updater;
let photos;

function serveAppFiles() {
  protocol.handle('app', async (request) => {
    const url = new URL(request.url);
    if (url.host !== 'drinker') return new Response('Not found', { status: 404 });
    const own = url.pathname.match(/^\/creations\/(custom-[a-z0-9-]{1,64})\.jpg$/i);
    if (own) {
      try {
        const bytes = await fs.readFile(path.join(creationsDir, own[1] + '.jpg'));
        return new Response(bytes, {
          headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-cache' },
        });
      } catch {
        return new Response('Not found', { status: 404 });
      }
    }
    const photo = url.pathname.match(/^\/photos\/(\d{1,10})\.jpg$/);
    if (photo) {
      await catalog.info(); // Loads the saved collection so the photo's address is known.
      const bytes = await photos.get(photo[1]);
      return bytes
        ? new Response(bytes, {
            headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'max-age=604800' },
          })
        : new Response('Not found', { status: 404 });
    }
    let pathname;
    try {
      pathname = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
    } catch {
      return new Response('Bad request', { status: 400 });
    }
    const file = path.resolve(SRC_DIR, '.' + pathname);
    if (!file.startsWith(SRC_DIR + path.sep)) return new Response('Not found', { status: 404 });
    // Never cache app files: after an update (or an edit in development) the new code must load.
    const response = await net.fetch(pathToFileURL(file).toString());
    const headers = new Headers(response.headers);
    headers.set('Cache-Control', 'no-store');
    return new Response(response.body, { status: response.status, headers });
  });
}

function isOwnFrame(event) {
  return event.senderFrame?.url.startsWith(APP_ORIGIN + '/');
}

function handle(channel, listener) {
  ipcMain.handle(channel, async (event, ...args) => {
    if (!isOwnFrame(event)) throw Error('Blocked');
    return listener(...args);
  });
}

function registerIpc() {
  handle('catalog:get', async (options) => {
    try {
      return await catalog.getCatalog({ force: Boolean(options?.force) });
    } catch (error) {
      return { error: error.code || 'unreachable', message: error.message, drinks: [] };
    }
  });
  handle('key:status', () => keyStore.status());
  handle('key:set', async (key) => {
    const value = String(key).trim();
    try {
      await verifyKey(value);
    } catch (error) {
      return { ok: false, code: error.code, message: error.message };
    }
    try {
      keyStore.set(value);
    } catch {
      return { ok: false, code: 'storage', message: 'Could not save the key on this computer.' };
    }
    catalog.resetThrottle();
    return { ok: true, ...keyStore.status() };
  });
  handle('key:clear', () => {
    keyStore.clear();
    return keyStore.status();
  });
  handle('offline:status', async () => ({
    recipes: keyStore.get() ? await catalog.info() : null,
    photos: await photos.status(),
  }));
  handle('offline:download', async () => {
    let last = 0;
    return photos.downloadAll((progress) => {
      // At most a few updates a second reach the page.
      if (progress.done < progress.total && Date.now() - last < 250) return;
      last = Date.now();
      mainWindow?.webContents.send('offline:progress', progress);
    });
  });
  handle('offline:cancel', () => photos.cancel());
  handle('offline:clear', async () => {
    await photos.clear();
    return photos.status();
  });
  handle('update:state', () => updater.state());
  handle('update:check', () => updater.check());
  handle('update:auto', (value) => updater.setAuto(value === true));
  handle('update:install', () => updater.install());
  handle('pdf:save', async (name) => {
    const safeName =
      String(name ?? '')
        .replace(/[<>:"/\\|?*\u0000-\u001f]+/g, '')
        .trim()
        .slice(0, 100) || 'The Drinker';
    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
      title: 'Save as PDF',
      defaultPath: path.join(app.getPath('documents'), safeName + '.pdf'),
      filters: [{ name: 'PDF', extensions: ['pdf'] }],
    });
    if (canceled || !filePath) return { ok: false, canceled: true };
    try {
      const pdf = await mainWindow.webContents.printToPDF({
        // Without background printing the page margins stay white, not the window's dark color.
        printBackground: false,
        pageSize: 'Letter',
      });
      await fs.writeFile(filePath, pdf);
      return { ok: true, name: path.basename(filePath) };
    } catch {
      return { ok: false, message: 'Could not save the PDF there. Try another folder.' };
    }
  });
  // Photos of the user's own drinks: chosen with the system dialog, shrunk, and saved as JPEG.
  handle('creation-photo:choose', async (id) => {
    if (!isDrinkId(id)) return { ok: false, message: 'Save the drink first.' };
    const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
      title: 'Choose a photo of your drink',
      defaultPath: app.getPath('pictures'),
      filters: [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp'] }],
      properties: ['openFile'],
    });
    if (canceled || !filePaths.length) return { ok: false, canceled: true };
    try {
      const { size } = await fs.stat(filePaths[0]);
      if (size > MAX_PHOTO_BYTES)
        return { ok: false, message: 'That image is too large (25 MB at most).' };
      let image = nativeImage.createFromBuffer(await fs.readFile(filePaths[0]));
      if (image.isEmpty())
        return { ok: false, message: 'That file could not be read as an image.' };
      const { width, height } = image.getSize();
      const scale = Math.min(1, 1000 / Math.max(width, height));
      if (scale < 1)
        image = image.resize({
          width: Math.round(width * scale),
          height: Math.round(height * scale),
          quality: 'best',
        });
      await fs.mkdir(creationsDir, { recursive: true });
      const file = path.join(creationsDir, id + '.jpg');
      await fs.writeFile(file + '.tmp', image.toJPEG(85));
      await fs.rename(file + '.tmp', file);
      return { ok: true, stamp: String(Date.now()) };
    } catch {
      return { ok: false, message: 'Could not save that photo.' };
    }
  });
  handle('creation-photo:remove', async (id) => {
    if (!isDrinkId(id)) return false;
    await fs.rm(path.join(creationsDir, id + '.jpg'), { force: true });
    return true;
  });
  // Bar-side mode: a narrow window at the screen's edge that can stay on top, and keep-awake.
  let awakeId = null;
  handle('barside:set', (on, onTop) => {
    if (!mainWindow) return false;
    if (on) {
      if (!normalBounds) {
        wasMaximized = mainWindow.isMaximized();
        normalBounds = mainWindow.getNormalBounds();
        if (wasMaximized) mainWindow.unmaximize();
        if (mainWindow.isFullScreen()) mainWindow.setFullScreen(false);
        const area = screen.getDisplayMatching(normalBounds).workArea;
        const height = Math.min(860, area.height - 40);
        mainWindow.setBounds({
          width: 440,
          height,
          x: area.x + area.width - 440 - 20,
          y: area.y + Math.round((area.height - height) / 2),
        });
      }
      mainWindow.setAlwaysOnTop(Boolean(onTop), 'floating');
    } else {
      mainWindow.setAlwaysOnTop(false);
      if (normalBounds) mainWindow.setBounds(normalBounds);
      if (normalBounds && wasMaximized) mainWindow.maximize();
      normalBounds = null;
    }
    return true;
  });
  handle('power:keep-awake', (on) => {
    if (on && awakeId === null) awakeId = powerSaveBlocker.start('prevent-display-sleep');
    if (!on && awakeId !== null) {
      powerSaveBlocker.stop(awakeId);
      awakeId = null;
    }
    return awakeId !== null;
  });
  // Automatic backups. The page sends its backup JSON; the folder is only ever chosen here.
  handle('autobackup:state', () => autoBackup.state());
  handle('autobackup:folder', async () => {
    const current = (await autoBackup.state()).folder;
    const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
      title: 'Choose a folder for automatic backups',
      defaultPath: current ?? app.getPath('documents'),
      properties: ['openDirectory', 'createDirectory'],
    });
    if (canceled || !filePaths.length) return autoBackup.state();
    await autoBackup.setFolder(filePaths[0]);
    return autoBackup.state();
  });
  handle('autobackup:every', async (every) => {
    await autoBackup.setEvery(every);
    return autoBackup.state();
  });
  handle('autobackup:run', (text, force) => autoBackup.run(text, { force }));
  handle('autobackup:show', async () => {
    const { folder } = await autoBackup.state();
    if (folder) await shell.openPath(folder);
  });
  handle('backup:save', async (text) => {
    if (typeof text !== 'string' || Buffer.byteLength(text) > MAX_BACKUP_BYTES)
      return { ok: false, message: 'This backup is too large to save.' };
    const date = new Date().toISOString().slice(0, 10);
    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
      title: 'Save a backup of your data',
      defaultPath: path.join(app.getPath('documents'), `The Drinker backup ${date}.json`),
      filters: BACKUP_FILTERS,
    });
    if (canceled || !filePath) return { ok: false, canceled: true };
    try {
      await fs.writeFile(filePath, text, 'utf8');
      return { ok: true, name: path.basename(filePath) };
    } catch {
      return { ok: false, message: 'Could not write the backup file there. Try another folder.' };
    }
  });
  handle('backup:open', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
      title: 'Restore from a backup',
      defaultPath: app.getPath('documents'),
      filters: [...BACKUP_FILTERS, { name: 'All files', extensions: ['*'] }],
      properties: ['openFile'],
    });
    if (canceled || !filePaths.length) return { ok: false, canceled: true };
    try {
      const { size } = await fs.stat(filePaths[0]);
      if (size > MAX_BACKUP_BYTES)
        return { ok: false, message: 'That file is too large to be a The Drinker backup.' };
      return {
        ok: true,
        name: path.basename(filePaths[0]),
        text: await fs.readFile(filePaths[0], 'utf8'),
      };
    } catch {
      return { ok: false, message: 'Could not read that file.' };
    }
  });
}

function guardNetwork() {
  // Recipe photos load only while the user has their own API key configured.
  session.defaultSession.webRequest.onBeforeRequest({ urls: PROVIDER_URLS }, (details, callback) =>
    callback({ cancel: !keyStore.get() }),
  );
  session.defaultSession.setPermissionRequestHandler((_wc, _permission, callback) =>
    callback(false),
  );
}

function openExternally(url) {
  try {
    if (new URL(url).protocol === 'https:') shell.openExternal(url);
  } catch {
    /* Ignore malformed links. */
  }
}

function createWindow() {
  const saved = readWindowState();
  mainWindow = new BrowserWindow({
    ...DEFAULT_SIZE,
    ...saved?.bounds,
    minWidth: 380,
    minHeight: 560,
    backgroundColor: '#090b13',
    // Packaged builds take the icon from the .exe; this covers `npm start` in development.
    ...(app.isPackaged ? {} : { icon: path.join(__dirname, '..', 'build', 'icon.ico') }),
    title: 'The Drinker',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    openExternally(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith(APP_ORIGIN + '/')) return;
    event.preventDefault();
    openExternally(url);
  });
  mainWindow.once('ready-to-show', () => {
    if (saved?.maximized) mainWindow.maximize();
    mainWindow.show();
  });
  mainWindow.on('close', saveWindowState);
  mainWindow.on('closed', () => {
    mainWindow = null;
    normalBounds = null;
  });
  mainWindow.loadURL(APP_ORIGIN + '/index.html');
}

app.on('second-instance', () => {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.focus();
});

app.whenReady().then(() => {
  const userData = app.getPath('userData');
  creationsDir = path.join(userData, 'creations');
  autoBackup = createAutoBackup({ settingsFile: path.join(userData, 'auto-backup.json') });
  keyStore = createKeyStore({ file: path.join(userData, 'api-key.json'), crypto: safeStorage });
  catalog = createCatalogService({
    cacheFile: path.join(userData, 'cocktails.json'),
    getApiKey: () => keyStore.get(),
  });
  photos = createPhotoCache({
    dir: path.join(userData, 'photos'),
    getUrl: (id) => catalog.photoUrl(id),
    listIds: () => (keyStore.get() ? catalog.cachedIds() : []),
    hasKey: () => Boolean(keyStore.get()),
  });
  updater = createUpdater({
    app,
    prefsFile: path.join(userData, 'preferences.json'),
    onState: (state) => mainWindow?.webContents.send('update:state', state),
  });
  serveAppFiles();
  guardNetwork();
  registerIpc();
  createWindow();
  updater.start();
  app.on('activate', () => {
    if (!BrowserWindow.getAllWindows().length) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
