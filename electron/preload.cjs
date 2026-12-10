const { contextBridge, ipcRenderer } = require('electron');

// The only bridge between the page and the main process. The API key goes in; it never comes back out.
contextBridge.exposeInMainWorld('drinker', {
  getCatalog: (options) => ipcRenderer.invoke('catalog:get', { force: Boolean(options?.force) }),
  keyStatus: () => ipcRenderer.invoke('key:status'),
  setApiKey: (key) => ipcRenderer.invoke('key:set', String(key ?? '')),
  clearApiKey: () => ipcRenderer.invoke('key:clear'),
  saveBackup: (text) => ipcRenderer.invoke('backup:save', String(text)),
  openBackup: () => ipcRenderer.invoke('backup:open'),
  savePdf: (name) => ipcRenderer.invoke('pdf:save', String(name ?? '')),
  offlineStatus: () => ipcRenderer.invoke('offline:status'),
  downloadPhotos: () => ipcRenderer.invoke('offline:download'),
  cancelPhotos: () => ipcRenderer.invoke('offline:cancel'),
  clearPhotos: () => ipcRenderer.invoke('offline:clear'),
  onPhotoProgress: (listener) => {
    ipcRenderer.on('offline:progress', (_event, progress) => listener(progress));
  },
  updateState: () => ipcRenderer.invoke('update:state'),
  checkForUpdates: () => ipcRenderer.invoke('update:check'),
  setAutoUpdate: (value) => ipcRenderer.invoke('update:auto', value === true),
  installUpdate: () => ipcRenderer.invoke('update:install'),
  onUpdateState: (listener) => {
    ipcRenderer.on('update:state', (_event, state) => listener(state));
  },
});
