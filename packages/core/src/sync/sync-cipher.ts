import type { CryptoAdapter } from '../ports/adapters';

const MAX_SNAPSHOT_BYTES = 50 * 1024 * 1024;

export interface SyncKeyMaterial {
  key: Uint8Array;
  salt: Uint8Array;
  memory: number;
  iterations: number;
  parallelism: number;
}

interface EncryptedEnvelopeV1 {
  version: 1;
  kdf: {
    name: 'argon2id';
    salt: string;
    memory: number;
    iterations: number;
    parallelism: number;
  };
  cipher: {
    name: 'aes-256-gcm';
    nonce: string;
  };
  ciphertext: string;
  mac: string;
}

const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function toBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i]!;
    const b = bytes[i + 1];
    const c = bytes[i + 2];
    const n = (a << 16) | ((b ?? 0) << 8) | (c ?? 0);
    out += B64_CHARS[(n >> 18) & 63];
    out += B64_CHARS[(n >> 12) & 63];
    out += b === undefined ? '=' : B64_CHARS[(n >> 6) & 63];
    out += c === undefined ? '=' : B64_CHARS[n & 63];
  }
  return out;
}

function fromBase64(b64: string): Uint8Array {
  const clean = b64.replace(/=+$/, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let p = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const a = B64_CHARS.indexOf(clean[i]!);
    const b = B64_CHARS.indexOf(clean[i + 1]!);
    const c = i + 2 < clean.length ? B64_CHARS.indexOf(clean[i + 2]!) : 0;
    const d = i + 3 < clean.length ? B64_CHARS.indexOf(clean[i + 3]!) : 0;
    const n = (a << 18) | (b << 12) | (c << 6) | d;
    out[p++] = (n >> 16) & 255;
    if (i + 2 < clean.length) out[p++] = (n >> 8) & 255;
    if (i + 3 < clean.length) out[p++] = n & 255;
  }
  return out;
}

/**
 * Wire-compatible E2EE SyncCipher (Envelope v1: Argon2id + AES-256-GCM).
 * Interoperates seamlessly across Electron, React Native, and legacy Flutter backups.
 */
export class SyncCipher {
  constructor(
    private readonly crypto: CryptoAdapter,
    private readonly defaults = { memory: 19456, iterations: 2, parallelism: 1 },
  ) {}

  async deriveNew(password: string): Promise<SyncKeyMaterial> {
    this.validatePassword(password);
    const salt = this.crypto.randomBytes(16);
    const key = await this.crypto.deriveArgon2id({
      password,
      salt,
      memory: this.defaults.memory,
      iterations: this.defaults.iterations,
      parallelism: this.defaults.parallelism,
      hashLength: 32,
    });
    return { key, salt, ...this.defaults };
  }

  async deriveFromEnvelope(password: string, encrypted: Uint8Array): Promise<SyncKeyMaterial> {
    this.validatePassword(password);
    const env = this.decodeEnvelope(encrypted);
    this.validateKdfParams(env.kdf.memory, env.kdf.iterations, env.kdf.parallelism);
    const salt = fromBase64(env.kdf.salt);
    const key = await this.crypto.deriveArgon2id({
      password,
      salt,
      memory: env.kdf.memory,
      iterations: env.kdf.iterations,
      parallelism: env.kdf.parallelism,
      hashLength: 32,
    });
    return {
      key,
      salt,
      memory: env.kdf.memory,
      iterations: env.kdf.iterations,
      parallelism: env.kdf.parallelism,
    };
  }

  async encrypt(plaintext: Uint8Array, material: SyncKeyMaterial): Promise<Uint8Array> {
    const nonce = this.crypto.randomBytes(12);
    const { ciphertext, mac } = await this.crypto.encryptAes256Gcm({
      key: material.key,
      nonce,
      plaintext,
    });
    const envelope: EncryptedEnvelopeV1 = {
      version: 1,
      kdf: {
        name: 'argon2id',
        salt: toBase64(material.salt),
        memory: material.memory,
        iterations: material.iterations,
        parallelism: material.parallelism,
      },
      cipher: { name: 'aes-256-gcm', nonce: toBase64(nonce) },
      ciphertext: toBase64(ciphertext),
      mac: toBase64(mac),
    };
    return new TextEncoder().encode(JSON.stringify(envelope));
  }

  async decrypt(encrypted: Uint8Array, material: SyncKeyMaterial): Promise<Uint8Array> {
    const env = this.decodeEnvelope(encrypted);
    if (toBase64(material.salt) !== env.kdf.salt) {
      throw new Error('Authentication failed: salt mismatch.');
    }
    return this.crypto.decryptAes256Gcm({
      key: material.key,
      nonce: fromBase64(env.cipher.nonce),
      ciphertext: fromBase64(env.ciphertext),
      mac: fromBase64(env.mac),
    });
  }

  private decodeEnvelope(encrypted: Uint8Array): EncryptedEnvelopeV1 {
    if (encrypted.byteLength > MAX_SNAPSHOT_BYTES) {
      throw new Error('Snapshot acima do limite de 50 MB.');
    }
    const parsed = JSON.parse(new TextDecoder().decode(encrypted)) as Partial<EncryptedEnvelopeV1>;
    if (!parsed || parsed.version !== 1 || !parsed.kdf || !parsed.cipher) {
      throw new Error('Arquivo de sincronização inválido.');
    }
    return parsed as EncryptedEnvelopeV1;
  }

  private validatePassword(password: string): void {
    if (password.length < 12 || password.length > 256) {
      throw new Error('A senha deve ter entre 12 e 256 caracteres.');
    }
  }

  private validateKdfParams(memory: number, iterations: number, parallelism: number): void {
    if (
      memory < 8192 ||
      memory > 131072 ||
      iterations < 1 ||
      iterations > 10 ||
      parallelism < 1 ||
      parallelism > 4
    ) {
      throw new Error('Parâmetros criptográficos inválidos.');
    }
  }
}
