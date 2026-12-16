/* global require: readonly */
// eslint-disable-next-line @typescript-eslint/no-require-imports -- Electron loads this preload as CommonJS.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('managerSocial', {
  runSync: (input) => ipcRenderer.invoke('run-sync', input),
  onStatus: (callback) => {
    const listener = (_event, value) => callback(value);
    ipcRenderer.on('sync-status', listener);
    return () => ipcRenderer.removeListener('sync-status', listener);
  }
});
