import type { SecretStoreAdapter } from '@saldo/core';

const FALLBACK_PREFIX = 'saldo.secret.fallback.';

/**
 * Electron renderer `SecretStoreAdapter` backed by OS-encrypted Electron `safeStorage`
 * in the main process (with an explicit in-memory fallback for non-Electron previews).
 */
export class ElectronSecretStoreAdapter implements SecretStoreAdapter {
  private readonly memoryFallback = new Map<string, string>();

  async getSecret(key: string): Promise<string | null> {
    if (window.saldoDesktop?.secrets) {
      return window.saldoDesktop.secrets.get(key);
    }
    return this.memoryFallback.get(FALLBACK_PREFIX + key) ?? null;
  }

  async setSecret(key: string, value: string): Promise<void> {
    if (window.saldoDesktop?.secrets) {
      await window.saldoDesktop.secrets.set(key, value);
      return;
    }
    this.memoryFallback.set(FALLBACK_PREFIX + key, value);
  }

  async deleteSecret(key: string): Promise<void> {
    if (window.saldoDesktop?.secrets) {
      await window.saldoDesktop.secrets.delete(key);
      return;
    }
    this.memoryFallback.delete(FALLBACK_PREFIX + key);
  }
}
