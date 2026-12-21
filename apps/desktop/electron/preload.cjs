const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('saldoDesktop', {
  platform: process.platform,
  versions: {
    electron: process.versions.electron,
    node: process.versions.node,
  },
  secrets: {
    get: (key) => ipcRenderer.invoke('secrets:get', key),
    set: (key, value) => ipcRenderer.invoke('secrets:set', key, value),
    delete: (key) => ipcRenderer.invoke('secrets:delete', key),
  },
  driveAuth: {
    isConfigured: () => ipcRenderer.invoke('driveAuth:isConfigured'),
    connect: () => ipcRenderer.invoke('driveAuth:connect'),
    restore: () => ipcRenderer.invoke('driveAuth:restore'),
    invalidateCachedSession: () => ipcRenderer.invoke('driveAuth:invalidate'),
    disconnect: () => ipcRenderer.invoke('driveAuth:disconnect'),
  },
});
