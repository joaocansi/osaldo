import { gcm } from '@noble/ciphers/aes.js';
import { argon2id } from '@noble/hashes/argon2.js';
import { randomBytes as nobleRandomBytes } from '@noble/hashes/utils.js';
import type { CryptoAdapter } from '../ports/adapters';

/**
 * Universal pure-TypeScript `CryptoAdapter` implementing RFC 9106 Argon2id
 * and AES-256-GCM via `@noble/hashes` + `@noble/ciphers`.
 *
 * Wire-compatible with Flutter's `package:cryptography` Envelope v1 format
 * and runs identically across Electron, Node.js, Browsers, and React Native.
 */
export class NobleCryptoAdapter implements CryptoAdapter {
  randomBytes(length: number): Uint8Array {
    return nobleRandomBytes(length);
  }

  async deriveArgon2id(params: {
    password: string;
    salt: Uint8Array;
    memory: number;
    iterations: number;
    parallelism: number;
    hashLength: number;
  }): Promise<Uint8Array> {
    return argon2id(new TextEncoder().encode(params.password), params.salt, {
      m: params.memory,
      t: params.iterations,
      p: params.parallelism,
      dkLen: params.hashLength,
    });
  }

  async encryptAes256Gcm(params: {
    key: Uint8Array;
    nonce: Uint8Array;
    plaintext: Uint8Array;
  }): Promise<{ ciphertext: Uint8Array; mac: Uint8Array }> {
    const sealed = gcm(params.key, params.nonce).encrypt(params.plaintext);
    // AES-GCM appends the 16-byte authentication tag at the end.
    const tagStart = sealed.length - 16;
    return {
      ciphertext: sealed.slice(0, tagStart),
      mac: sealed.slice(tagStart),
    };
  }

  async decryptAes256Gcm(params: {
    key: Uint8Array;
    nonce: Uint8Array;
    ciphertext: Uint8Array;
    mac: Uint8Array;
  }): Promise<Uint8Array> {
    const combined = new Uint8Array(params.ciphertext.length + params.mac.length);
    combined.set(params.ciphertext, 0);
    combined.set(params.mac, params.ciphertext.length);
    try {
      return gcm(params.key, params.nonce).decrypt(combined);
    } catch {
      throw new Error('Authentication failed: invalid passphrase or tampered snapshot.');
    }
  }
}
