const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('node:path');
const { ElectronDriveOAuthService } = require('./oauth-loopback.cjs');
const { ElectronMainSecretStore } = require('./secret-store.cjs');

const secretStore = new ElectronMainSecretStore();
const driveOAuth = new ElectronDriveOAuthService(secretStore);

/** Registers secure IPC bridges for Google Drive OAuth loopback and OS secret storage. */
function registerIpcHandlers() {
  ipcMain.handle('secrets:get', (_evt, key) => secretStore.get(key));
  ipcMain.handle('secrets:set', (_evt, key, value) => {
    secretStore.set(key, value);
  });
  ipcMain.handle('secrets:delete', (_evt, key) => {
    secretStore.delete(key);
  });

  ipcMain.handle('driveAuth:isConfigured', () => driveOAuth.isConfigured());
  ipcMain.handle('driveAuth:connect', () => driveOAuth.connect());
  ipcMain.handle('driveAuth:restore', () => driveOAuth.restore());
  ipcMain.handle('driveAuth:invalidate', () => driveOAuth.invalidateCachedSession());
  ipcMain.handle('driveAuth:disconnect', () => driveOAuth.disconnect());
}

/** Creates the main desktop-native Saldo window (never switches to mobile chrome). */
function createMainWindow() {
  const win = new BrowserWindow({
    width: 1360,
    height: 840,
    minWidth: 640,
    minHeight: 540,
    title: 'Saldo',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    win.loadURL(devUrl);
  } else {
    win.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(() => {
  registerIpcHandlers();
  createMainWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
