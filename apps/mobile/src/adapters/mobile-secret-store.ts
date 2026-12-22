import { Platform } from 'react-native';
import { InMemorySecretStore, type SecretStoreAdapter } from '@saldo/core';

function sanitizeKey(key: string): string {
  // SecureStore only allows alphanumeric, ".", "-", and "_".
  return key.replace(/[^a-zA-Z0-9._-]/g, '_');
}

interface NativeSecureStoreModule {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
}

function loadNativeSecureStore(): NativeSecureStoreModule | null {
  if (Platform.OS === 'web') return null;
  try {
    return require('expo-secure-store') as NativeSecureStoreModule;
  } catch {
    return null;
  }
}

/**
 * Hardware-backed SecretStoreAdapter for `@saldo/mobile`:
 * - Android Keystore / iOS Keychain via `expo-secure-store` on native devices.
 * - Safe in-memory fallback on web dev previews.
 */
export class SecureMobileSecretStoreAdapter implements SecretStoreAdapter {
  private readonly fallback = new InMemorySecretStore();
  private readonly nativeStore = loadNativeSecureStore();

  async getSecret(key: string): Promise<string | null> {
    if (!this.nativeStore) return this.fallback.getSecret(key);
    try {
      return await this.nativeStore.getItemAsync(sanitizeKey(key));
    } catch {
      return this.fallback.getSecret(key);
    }
  }

  async setSecret(key: string, value: string): Promise<void> {
    if (!this.nativeStore) return this.fallback.setSecret(key, value);
    try {
      await this.nativeStore.setItemAsync(sanitizeKey(key), value);
    } catch {
      await this.fallback.setSecret(key, value);
    }
  }

  async deleteSecret(key: string): Promise<void> {
    if (!this.nativeStore) return this.fallback.deleteSecret(key);
    try {
      await this.nativeStore.deleteItemAsync(sanitizeKey(key));
    } catch {
      await this.fallback.deleteSecret(key);
    }
  }
}
