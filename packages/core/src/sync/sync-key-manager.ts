import type { SecretStoreAdapter } from '../ports/adapters';
import { SYNC_SECRET_KEYS } from './oauth-utils';
import type { SyncCipher, SyncKeyMaterial } from './sync-cipher';

interface StoredKeyJson {
  key: number[];
  salt: number[];
  memory: number;
  iterations: number;
  parallelism: number;
}

/**
 * Manages client-side E2EE derived sync key persistence inside `SecretStoreAdapter`.
 * Mirrors Flutter's `SyncKeyManager` — the derived key never touches SQLite or Drive.
 */
export class SyncKeyManager {
  constructor(
    private readonly secretStore: SecretStoreAdapter,
    private readonly cipher: SyncCipher,
  ) {}

  async hasKey(): Promise<boolean> {
    const raw = await this.secretStore.getSecret(SYNC_SECRET_KEYS.syncEncryptionKey);
    return Boolean(raw && raw.length > 0);
  }

  async create(password: string): Promise<SyncKeyMaterial> {
    const material = await this.cipher.deriveNew(password);
    await this.save(material);
    return material;
  }

  async unlock(password: string, encryptedEnvelope: Uint8Array): Promise<SyncKeyMaterial> {
    const material = await this.cipher.deriveFromEnvelope(password, encryptedEnvelope);
    await this.cipher.decrypt(encryptedEnvelope, material);
    await this.save(material);
    return material;
  }

  async read(): Promise<SyncKeyMaterial | null> {
    const raw = await this.secretStore.getSecret(SYNC_SECRET_KEYS.syncEncryptionKey);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as StoredKeyJson;
      return {
        key: new Uint8Array(parsed.key),
        salt: new Uint8Array(parsed.salt),
        memory: parsed.memory,
        iterations: parsed.iterations,
        parallelism: parsed.parallelism,
      };
    } catch {
      return null;
    }
  }

  async clear(): Promise<void> {
    await this.secretStore.deleteSecret(SYNC_SECRET_KEYS.syncEncryptionKey);
  }

  private async save(material: SyncKeyMaterial): Promise<void> {
    const payload: StoredKeyJson = {
      key: Array.from(material.key),
      salt: Array.from(material.salt),
      memory: material.memory,
      iterations: material.iterations,
      parallelism: material.parallelism,
    };
    await this.secretStore.setSecret(SYNC_SECRET_KEYS.syncEncryptionKey, JSON.stringify(payload));
  }
}
