import {
  RemotePreconditionFailedError,
  type DriveRemoteStore,
  type RemoteSnapshot,
} from './google-drive-remote-store';
import type { SyncCipher, SyncKeyMaterial } from './sync-cipher';
import type { SyncMergeResult, SyncSnapshotStore, SyncSnapshotV3 } from './sync-snapshot';

/**
 * End-to-end encrypted pull -> merge -> push sync engine with optimistic concurrency retries.
 * Mirrors Flutter's `SyncEngine` protocol.
 */
export class SyncEngine {
  constructor(
    private readonly localStore: SyncSnapshotStore,
    private readonly cipher: SyncCipher,
  ) {}

  async synchronize(params: {
    remoteStore: DriveRemoteStore;
    key: SyncKeyMaterial;
  }): Promise<SyncMergeResult> {
    const { remoteStore, key } = params;
    let remote: RemoteSnapshot | null = null;

    for (let attempt = 0; attempt < 3; attempt++) {
      remote = await remoteStore.download();
      let merge: SyncMergeResult = { changed: false, conflicts: 0 };

      if (remote) {
        const clear = await this.cipher.decrypt(remote.bytes, key);
        const decoded = JSON.parse(new TextDecoder().decode(clear)) as SyncSnapshotV3;
        if (!decoded || typeof decoded !== 'object') {
          throw new Error('Snapshot remoto inválido.');
        }
        merge = await this.localStore.merge(decoded);
      }

      const snapshot = await this.localStore.exportSnapshot();
      const encrypted = await this.cipher.encrypt(
        new TextEncoder().encode(JSON.stringify(snapshot)),
        key,
      );

      try {
        await remoteStore.upload(encrypted, remote);
        return merge;
      } catch (err) {
        if (err instanceof RemotePreconditionFailedError && attempt < 2) {
          continue;
        }
        throw err;
      }
    }

    throw new RemotePreconditionFailedError();
  }

  async resetRemote(params: {
    remoteStore: DriveRemoteStore;
    key: SyncKeyMaterial;
  }): Promise<string> {
    const { remoteStore, key } = params;
    const resetId = `reset_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const clear = new TextEncoder().encode(
      JSON.stringify(this.localStore.emptyResetSnapshot(resetId)),
    );

    for (let attempt = 0; attempt < 3; attempt++) {
      const previous = await remoteStore.download();
      if (previous) {
        const existing = await this.cipher.decrypt(previous.bytes, key);
        const decoded = JSON.parse(new TextDecoder().decode(existing)) as { schemaVersion?: number };
        if (!decoded || ![1, 2, 3].includes(decoded.schemaVersion ?? 0)) {
          throw new Error('Snapshot remoto inválido.');
        }
      }
      const encrypted = await this.cipher.encrypt(clear, key);
      try {
        await remoteStore.upload(encrypted, previous);
        return resetId;
      } catch (err) {
        if (err instanceof RemotePreconditionFailedError && attempt < 2) {
          continue;
        }
        throw err;
      }
    }

    throw new RemotePreconditionFailedError();
  }
}
