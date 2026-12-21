const { app, safeStorage } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

/**
 * OS-protected secret storage for Electron using `safeStorage` (libsecret / DPAPI / Keychain).
 * Secrets (OAuth tokens and derived E2EE sync key) are stored outside localStorage/SQLite.
 */
class ElectronMainSecretStore {
  get filePath() {
    return path.join(app.getPath('userData'), 'saldo-secrets.json');
  }

  readAll() {
    try {
      if (!fs.existsSync(this.filePath)) return {};
      const parsed = JSON.parse(fs.readFileSync(this.filePath, 'utf8'));
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  writeAll(map) {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(this.filePath, JSON.stringify(map, null, 2), { mode: 0o600 });
  }

  get(key) {
    const map = this.readAll();
    const entry = map[key];
    if (!entry || typeof entry !== 'object') return null;
    try {
      if (entry.enc && safeStorage.isEncryptionAvailable()) {
        return safeStorage.decryptString(Buffer.from(entry.value, 'base64'));
      }
      return Buffer.from(entry.value, 'base64').toString('utf8');
    } catch {
      return null;
    }
  }

  set(key, value) {
    const map = this.readAll();
    const canEncrypt = safeStorage.isEncryptionAvailable();
    const encoded = canEncrypt
      ? safeStorage.encryptString(value).toString('base64')
      : Buffer.from(value, 'utf8').toString('base64');
    map[key] = { enc: canEncrypt, value: encoded };
    this.writeAll(map);
  }

  delete(key) {
    const map = this.readAll();
    if (key in map) {
      delete map[key];
      this.writeAll(map);
    }
  }
}

module.exports = { ElectronMainSecretStore };
