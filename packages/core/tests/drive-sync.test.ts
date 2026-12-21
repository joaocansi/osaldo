import { describe, expect, it } from 'vitest';
import {
  AccountChangeConfirmationError,
  DriveSyncController,
  GoogleDriveRemoteStore,
  InMemoryDatabaseAdapter,
  InMemorySecretStore,
  NobleCryptoAdapter,
  RemotePreconditionFailedError,
  SyncCipher,
  SyncEngine,
  SyncKeyManager,
  SyncSnapshotStore,
  isValidGoogleOAuthClientId,
  mapDesktopOAuthError,
  type DriveAuthAdapter,
  type DriveRemoteStore,
  type RemoteSnapshot,
} from '../src/index';

class MockDriveRemoteStore implements DriveRemoteStore {
  snapshot: RemoteSnapshot | null = null;
  versionCounter = 0;
  failNextUploadPrecondition = false;

  async download(): Promise<RemoteSnapshot | null> {
    return this.snapshot ? { ...this.snapshot } : null;
  }

  async upload(bytes: Uint8Array, previous?: RemoteSnapshot | null): Promise<void> {
    if (this.failNextUploadPrecondition) {
      this.failNextUploadPrecondition = false;
      this.versionCounter++;
      if (this.snapshot) this.snapshot.version = String(this.versionCounter);
      throw new RemotePreconditionFailedError();
    }
    if (previous && this.snapshot && previous.version !== this.snapshot.version) {
      throw new RemotePreconditionFailedError();
    }
    this.versionCounter++;
    this.snapshot = {
      fileId: 'file_osaldo_v1',
      bytes: new Uint8Array(bytes),
      version: String(this.versionCounter),
    };
  }
}

describe('@saldo/core — OAuth validation & error mapping', () => {
  it('validates Google OAuth Client IDs identically to Flutter', () => {
    expect(isValidGoogleOAuthClientId('1234567890-abc_DEF-123.apps.googleusercontent.com')).toBe(true);
    expect(isValidGoogleOAuthClientId('not-a-client-id')).toBe(false);
    expect(isValidGoogleOAuthClientId('')).toBe(false);
  });

  it('maps desktop OAuth error codes to friendly pt-BR messages', () => {
    expect(mapDesktopOAuthError('access_denied').message).toContain('cancelada');
    expect(mapDesktopOAuthError('invalid_client').message).toContain('GOOGLE_DESKTOP_CLIENT_SECRET');
    expect(mapDesktopOAuthError('redirect_uri_mismatch').message).toContain('App para computador');
  });
});

describe('@saldo/core — GoogleDriveRemoteStore HTTP protocol', () => {
  it('uploads multipart on first sync, checks version before PATCH, and translates 403/401', async () => {
    const calls: Array<{ url: string; method: string }> = [];
    const remote = new GoogleDriveRemoteStore('token_123', async (url, init) => {
      const method = init?.method ?? 'GET';
      calls.push({ url, method });
      if (url.includes('spaces=appDataFolder')) {
        return new Response(JSON.stringify({ files: [] }), { status: 200 });
      }
      if (url.includes('uploadType=multipart')) {
        return new Response(JSON.stringify({ id: 'drv_1' }), { status: 200 });
      }
      if (url.includes('fields=id,version')) {
        return new Response(JSON.stringify({ id: 'drv_1', version: '2' }), { status: 200 });
      }
      if (url.includes('uploadType=media')) {
        return new Response(JSON.stringify({ id: 'drv_1' }), { status: 200 });
      }
      return new Response('not found', { status: 404 });
    });

    expect(await remote.download()).toBeNull();
    await remote.upload(new Uint8Array([1, 2, 3]), null);
    expect(calls.some((c) => c.method === 'POST' && c.url.includes('uploadType=multipart'))).toBe(true);

    // Mismatched version triggers optimistic concurrency guard
    await expect(
      remote.upload(new Uint8Array([4, 5]), { fileId: 'drv_1', bytes: new Uint8Array(), version: '1' }),
    ).rejects.toBeInstanceOf(RemotePreconditionFailedError);

    // Matching version performs PATCH
    await remote.upload(new Uint8Array([4, 5]), { fileId: 'drv_1', bytes: new Uint8Array(), version: '2' });
    expect(calls.some((c) => c.method === 'PATCH' && c.url.includes('uploadType=media'))).toBe(true);
  });
});

describe('@saldo/core — DriveSyncController E2EE multi-device flow', () => {
  it('encrypts with Noble Argon2id + AES-256-GCM, syncs across two devices, and guards account switches', async () => {
    const sharedRemote = new MockDriveRemoteStore();
    const crypto = new NobleCryptoAdapter();
    const cipher = new SyncCipher(crypto, { memory: 8192, iterations: 1, parallelism: 1 });

    // Device A (Desktop)
    const dbA = new InMemoryDatabaseAdapter();
    const secretsA = new InMemorySecretStore();
    let email = 'joao@gmail.com';
    const authA: DriveAuthAdapter = {
      isConfigured: () => true,
      connect: async () => ({ accessToken: 'tok_a', accountEmail: email }),
      restore: async () => ({ accessToken: 'tok_a', accountEmail: email }),
      invalidateCachedSession: async () => {},
      disconnect: async () => {},
    };
    const ctrlA = new DriveSyncController(
      authA,
      dbA,
      new SyncKeyManager(secretsA, cipher),
      new SyncEngine(new SyncSnapshotStore(dbA), cipher),
      async () => {},
      () => sharedRemote,
    );

    await dbA.upsertAccount({
      id: 'acc_itau',
      name: 'Itaú',
      kind: 'account',
      openingBalanceCents: 250000,
      creditLimitCents: 0,
      closingDay: 1,
      dueDay: 10,
      archived: false,
      updatedAt: Date.now(),
      originDeviceId: 'dev_a',
      vectorClock: { dev_a: 1 },
    });

    sharedRemote.failNextUploadPrecondition = true;
    await ctrlA.connect('senha-super-segura-2026');
    expect(ctrlA.getState().status).toBe('synced');
    expect(ctrlA.getState().accountEmail).toBe('joao@gmail.com');
    expect(sharedRemote.snapshot).not.toBeNull();

    // Device B (Mobile) restores encrypted snapshot with the same passphrase
    const dbB = new InMemoryDatabaseAdapter();
    const secretsB = new InMemorySecretStore();
    let hydratedB = false;
    const ctrlB = new DriveSyncController(
      authA,
      dbB,
      new SyncKeyManager(secretsB, cipher),
      new SyncEngine(new SyncSnapshotStore(dbB), cipher),
      async () => {
        hydratedB = true;
      },
      () => sharedRemote,
    );

    // Wrong passphrase fails cleanly without corrupting DB
    await expect(ctrlB.connect('senha-errada-123456')).rejects.toThrow();
    expect(await dbB.listAccounts()).toHaveLength(0);

    // Correct passphrase decrypts & merges
    await ctrlB.connect('senha-super-segura-2026');
    expect(hydratedB).toBe(true);
    const syncedAccounts = await dbB.listAccounts();
    expect(syncedAccounts).toHaveLength(1);
    expect(syncedAccounts[0]?.name).toBe('Itaú');

    // Account change safety guard
    email = 'outro@gmail.com';
    await expect(ctrlA.connect('senha-super-segura-2026')).rejects.toBeInstanceOf(
      AccountChangeConfirmationError,
    );
  });
});
