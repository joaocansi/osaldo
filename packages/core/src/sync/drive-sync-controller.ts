import type { DatabaseAdapter, DriveAuthAdapter, DriveAuthSession } from '../ports/adapters';
import {
  DriveRemoteError,
  GoogleDriveRemoteStore,
  type DriveRemoteStore,
} from './google-drive-remote-store';
import { DriveAuthError } from './oauth-utils';
import type { SyncEngine } from './sync-engine';
import type { SyncKeyManager } from './sync-key-manager';

export type DriveSyncStatus =
  | 'disconnected'
  | 'syncing'
  | 'synced'
  | 'pending'
  | 'error'
  | 'resetting';

export interface DriveSyncState {
  enabled: boolean;
  configured: boolean;
  status: DriveSyncStatus;
  accountEmail: string | null;
  lastSyncAt: string | null;
  errorMessage: string | null;
  needsReconnect: boolean;
}

/** Raised when user connects a different Google Drive account than the previously linked one. */
export class AccountChangeConfirmationError extends Error {
  constructor(
    readonly previousEmail: string,
    readonly nextEmail: string,
  ) {
    super(`Conta Google diferente detectada (${previousEmail} → ${nextEmail}).`);
    this.name = 'AccountChangeConfirmationError';
  }
}

const SYNC_SETTINGS_META_KEY = 'sync.settings';

interface PersistedSyncSettings {
  enabled: boolean;
  accountEmail: string | null;
  lastSyncAt: string | null;
}

/**
 * Reactive controller orchestrating Google OAuth, passphrase key unlock/creation,
 * E2EE Drive synchronization, account-change safety, and debounced background pushes.
 */
export class DriveSyncController {
  private readonly listeners = new Set<() => void>();
  private session: DriveAuthSession | null = null;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private state: DriveSyncState = {
    enabled: false,
    configured: false,
    status: 'disconnected',
    accountEmail: null,
    lastSyncAt: null,
    errorMessage: null,
    needsReconnect: false,
  };

  constructor(
    private readonly auth: DriveAuthAdapter,
    private readonly db: DatabaseAdapter,
    private readonly keyManager: SyncKeyManager,
    private readonly engine: SyncEngine,
    private readonly onRemoteDataChanged: () => Promise<void>,
    private readonly remoteStoreFactory: (accessToken: string) => DriveRemoteStore = (token) =>
      new GoogleDriveRemoteStore(token),
  ) {}

  getState = (): DriveSyncState => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  async initialize(): Promise<void> {
    const configured = this.auth.isConfigured ? await this.auth.isConfigured() : true;
    const saved = await this.readPersistedSettings();
    this.updateState({
      configured,
      enabled: saved.enabled,
      accountEmail: saved.accountEmail,
      lastSyncAt: saved.lastSyncAt,
      status: saved.enabled ? 'pending' : 'disconnected',
      errorMessage: null,
      needsReconnect: false,
    });

    if (!saved.enabled) return;

    const [key, restored] = await Promise.all([this.keyManager.read(), this.auth.restore()]);
    this.session = restored;

    if (!key || !restored) {
      this.updateState({
        status: 'disconnected',
        needsReconnect: !restored,
        errorMessage: !key
          ? 'Informe novamente a senha de sincronização.'
          : 'Reconecte sua conta Google.',
      });
      return;
    }

    await this.syncNow();
  }

  async connect(
    passphrase: string,
    options: { allowAccountChange?: boolean } = {},
  ): Promise<void> {
    this.updateState({ errorMessage: null, status: 'syncing' });
    try {
      const newSession = await this.auth.connect();
      const previousEmail = this.state.accountEmail;
      const nextEmail = newSession.accountEmail;

      if (
        !options.allowAccountChange &&
        previousEmail &&
        nextEmail &&
        previousEmail !== nextEmail
      ) {
        await this.auth.disconnect();
        this.updateState({ status: 'disconnected' });
        throw new AccountChangeConfirmationError(previousEmail, nextEmail);
      }

      this.session = newSession;
      const remoteStore = this.remoteStoreFactory(newSession.accessToken);
      const remote = await remoteStore.download();
      if (!remote) {
        await this.keyManager.create(passphrase);
      } else {
        await this.keyManager.unlock(passphrase, remote.bytes);
      }

      const resolvedEmail = nextEmail ?? previousEmail;
      await this.savePersistedSettings({
        enabled: true,
        accountEmail: resolvedEmail,
        lastSyncAt: this.state.lastSyncAt,
      });
      this.updateState({
        enabled: true,
        accountEmail: resolvedEmail,
        needsReconnect: false,
      });

      await this.syncNow({ rethrowErrors: true });
    } catch (error) {
      if (error instanceof AccountChangeConfirmationError) throw error;
      this.updateState({
        status: 'error',
        errorMessage: this.safeError(error),
      });
      throw error;
    }
  }

  async reconnect(): Promise<void> {
    if (!this.state.enabled || this.state.status === 'resetting') return;
    this.updateState({ errorMessage: null, status: 'syncing' });
    try {
      const newSession = await this.auth.connect();
      if (
        this.state.accountEmail &&
        newSession.accountEmail &&
        this.state.accountEmail !== newSession.accountEmail
      ) {
        await this.auth.invalidateCachedSession();
        throw new DriveAuthError(
          `Selecione a conta ${this.state.accountEmail} para continuar sincronizando. Para trocar de Drive, desconecte primeiro.`,
        );
      }
      if (!(await this.keyManager.read())) {
        await this.auth.invalidateCachedSession();
        throw new DriveAuthError(
          'A chave de sincronização não está disponível. Desconecte e conecte novamente informando a senha.',
        );
      }
      this.session = newSession;
      this.updateState({ needsReconnect: false });
      await this.syncNow({ rethrowErrors: true });
    } catch (error) {
      this.updateState({ status: 'error', errorMessage: this.safeError(error) });
      throw error;
    }
  }

  async syncNow(options: { rethrowErrors?: boolean } = {}): Promise<void> {
    if (!this.state.enabled || this.state.status === 'resetting') return;
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }

    const key = await this.keyManager.read();
    if (!key) {
      this.updateState({
        status: 'disconnected',
        errorMessage: 'Informe novamente a senha de sincronização.',
      });
      return;
    }

    if (!this.session) {
      this.session = await this.auth.restore();
      if (!this.session) {
        this.updateState({
          status: 'disconnected',
          needsReconnect: true,
          errorMessage: 'Reconecte sua conta Google.',
        });
        return;
      }
    }

    this.updateState({ status: 'syncing', errorMessage: null });

    try {
      const merge = await this.runSynchronizeWithAuthRetry(key);
      if (merge.changed) {
        await this.onRemoteDataChanged();
      }
      const nowIso = new Date().toISOString();
      await this.savePersistedSettings({
        enabled: true,
        accountEmail: this.state.accountEmail,
        lastSyncAt: nowIso,
      });
      this.updateState({
        status: 'synced',
        lastSyncAt: nowIso,
        errorMessage: null,
        needsReconnect: false,
      });
    } catch (error) {
      const msg = this.safeError(error);
      const is401 = error instanceof DriveRemoteError && error.status === 401;
      this.updateState({
        status: is401 ? 'disconnected' : 'error',
        needsReconnect: is401,
        errorMessage: msg,
      });
      if (options.rethrowErrors) throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    this.session = null;
    try {
      await this.auth.disconnect();
    } catch {
      // Proceed cleaning local secrets regardless of remote disconnect status.
    }
    await this.keyManager.clear();
    await this.savePersistedSettings({
      enabled: false,
      accountEmail: null,
      lastSyncAt: null,
    });
    this.updateState({
      enabled: false,
      status: 'disconnected',
      accountEmail: null,
      lastSyncAt: null,
      errorMessage: null,
      needsReconnect: false,
    });
  }

  /** Schedules a debounced background sync after local database writes. */
  markLocalChange(): void {
    if (!this.state.enabled || this.state.status === 'resetting') return;
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.updateState({ status: 'pending' });
    this.debounceTimer = setTimeout(() => {
      void this.syncNow();
    }, 2500);
  }

  private async runSynchronizeWithAuthRetry(key: Awaited<ReturnType<SyncKeyManager['read']>>) {
    if (!key || !this.session) throw new DriveAuthError('Sessão indisponível.');
    try {
      return await this.engine.synchronize({
        remoteStore: this.remoteStoreFactory(this.session.accessToken),
        key,
      });
    } catch (err) {
      if (err instanceof DriveRemoteError && err.status === 401) {
        await this.auth.invalidateCachedSession();
        const refreshed = await this.auth.restore();
        if (!refreshed) throw err;
        this.session = refreshed;
        return this.engine.synchronize({
          remoteStore: this.remoteStoreFactory(refreshed.accessToken),
          key,
        });
      }
      throw err;
    }
  }

  private async readPersistedSettings(): Promise<PersistedSyncSettings> {
    const raw = await this.db.getSyncMeta(SYNC_SETTINGS_META_KEY);
    if (!raw) return { enabled: false, accountEmail: null, lastSyncAt: null };
    try {
      const parsed = JSON.parse(raw) as Partial<PersistedSyncSettings>;
      return {
        enabled: Boolean(parsed.enabled),
        accountEmail: parsed.accountEmail ?? null,
        lastSyncAt: parsed.lastSyncAt ?? null,
      };
    } catch {
      return { enabled: false, accountEmail: null, lastSyncAt: null };
    }
  }

  private async savePersistedSettings(next: PersistedSyncSettings): Promise<void> {
    await this.db.setSyncMeta(SYNC_SETTINGS_META_KEY, JSON.stringify(next));
  }

  private safeError(error: unknown): string {
    if (error instanceof DriveAuthError || error instanceof DriveRemoteError) {
      return error.message;
    }
    if (error instanceof Error) {
      if (error.message.includes('Authentication failed')) {
        return 'Senha de sincronização incorreta ou arquivo adulterado.';
      }
      return error.message;
    }
    return 'Não foi possível sincronizar. Tente novamente.';
  }

  private updateState(patch: Partial<DriveSyncState>): void {
    this.state = { ...this.state, ...patch };
    for (const listener of this.listeners) listener();
  }
}
