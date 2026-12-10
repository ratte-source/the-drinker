const { contextBridge, ipcRenderer } = require('electron');

// The only bridge between the page and the main process. The API key goes in; it never comes back out.
contextBridge.exposeInMainWorld('drinker', {
  getCatalog: (options) => ipcRenderer.invoke('catalog:get', { force: Boolean(options?.force) }),
  keyStatus: () => ipcRenderer.invoke('key:status'),
  setApiKey: (key) => ipcRenderer.invoke('key:set', String(key ?? '')),
  clearApiKey: () => ipcRenderer.invoke('key:clear'),
  saveBackup: (text) => ipcRenderer.invoke('backup:save', String(text)),
  openBackup: () => ipcRenderer.invoke('backup:open'),
});
