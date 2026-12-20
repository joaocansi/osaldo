const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('saldoDesktop', {
  platform: process.platform,
  versions: {
    electron: process.versions.electron,
    node: process.versions.node,
  },
});
