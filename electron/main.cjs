const {
  app,
  BrowserWindow,
  ipcMain,
  net,
  protocol,
  safeStorage,
  session,
  shell,
} = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { createCatalogService, verifyKey } = require('./catalog-service.cjs');
const { createKeyStore } = require('./key-store.cjs');

const APP_ORIGIN = 'app://drinker';
const SRC_DIR = path.join(__dirname, '..', 'src');
const PROVIDER_URLS = ['https://www.thecocktaildb.com/*', 'https://thecocktaildb.com/*'];

// A fixed custom origin keeps localStorage (favorites, bar, notes) stable across dev and packaged builds.
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

// Lets tests and development runs use a throwaway profile instead of the real one.
if (process.env.DRINKER_USER_DATA) app.setPath('userData', process.env.DRINKER_USER_DATA);

if (!app.requestSingleInstanceLock()) app.quit();

let mainWindow = null;
let keyStore;
let catalog;

function serveAppFiles() {
  protocol.handle('app', (request) => {
    const url = new URL(request.url);
    if (url.host !== 'drinker') return new Response('Not found', { status: 404 });
    let pathname;
    try {
      pathname = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
    } catch {
      return new Response('Bad request', { status: 400 });
    }
    const file = path.resolve(SRC_DIR, '.' + pathname);
    if (!file.startsWith(SRC_DIR + path.sep)) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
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
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 380,
    minHeight: 560,
    backgroundColor: '#090b13',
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
  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => (mainWindow = null));
  mainWindow.loadURL(APP_ORIGIN + '/index.html');
}

app.on('second-instance', () => {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.focus();
});

app.whenReady().then(() => {
  const userData = app.getPath('userData');
  keyStore = createKeyStore({ file: path.join(userData, 'api-key.json'), crypto: safeStorage });
  catalog = createCatalogService({
    cacheFile: path.join(userData, 'cocktails.json'),
    getApiKey: () => keyStore.get(),
  });
  serveAppFiles();
  guardNetwork();
  registerIpc();
  createWindow();
  app.on('activate', () => {
    if (!BrowserWindow.getAllWindows().length) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
