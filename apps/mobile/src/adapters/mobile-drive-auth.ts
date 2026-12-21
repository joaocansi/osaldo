import {
  DriveAuthError,
  GOOGLE_DRIVE_APPDATA_SCOPE,
  GoogleDriveRemoteStore,
  isValidGoogleOAuthClientId,
  type DriveAuthAdapter,
  type DriveAuthSession,
  type SecretStoreAdapter,
} from '@saldo/core';
import { MobileDriveTokenStore } from './mobile-drive-token-store';
import { getAndroidServerClientId } from './mobile-oauth-config';

/**
 * Native React Native Google Sign-In bridge contract.
 * Compatible with `@react-native-google-signin/google-signin` when Android native project is linked.
 */
export interface NativeGoogleSignInBridge {
  configure(params: { webClientId: string; scopes: string[] }): Promise<void> | void;
  signIn(): Promise<{ accessToken: string; email: string | null }>;
  signInSilently(): Promise<{ accessToken: string; email: string | null } | null>;
  clearCachedAccessToken(token: string): Promise<void>;
  revokeAccess(): Promise<void>;
}

/**
 * React Native `DriveAuthAdapter` mirroring Flutter's Android Google Sign-In flow:
 * - Validates `GOOGLE_ANDROID_SERVER_CLIENT_ID`
 * - Requests `drive.appdata` scope
 * - Caches valid access tokens for 50 minutes via `MobileDriveTokenStore`
 * - Translates GCP OAuth/SHA-1 errors into actionable pt-BR messages
 */
export class MobileDriveAuthAdapter implements DriveAuthAdapter {
  private readonly tokens: MobileDriveTokenStore;
  private initialized = false;

  constructor(
    secretStore: SecretStoreAdapter,
    private readonly nativeBridge?: NativeGoogleSignInBridge,
  ) {
    this.tokens = new MobileDriveTokenStore(secretStore);
  }

  isConfigured(): boolean {
    return isValidGoogleOAuthClientId(getAndroidServerClientId());
  }

  async connect(): Promise<DriveAuthSession> {
    const serverClientId = getAndroidServerClientId();
    if (!serverClientId) {
      throw new DriveAuthError(
        'Client ID Web ausente. Compile o app mobile com GOOGLE_ANDROID_SERVER_CLIENT_ID (mesmo Client ID Web do projeto GCP).',
      );
    }
    if (!isValidGoogleOAuthClientId(serverClientId)) {
      throw new DriveAuthError('GOOGLE_ANDROID_SERVER_CLIENT_ID está incompleto ou inválido.');
    }
    if (!this.nativeBridge) {
      throw new DriveAuthError(
        'Módulo nativo Google Sign-In não vinculado neste runtime. Vincule @react-native-google-signin/google-signin no build Android.',
      );
    }

    try {
      await this.ensureInitialized(serverClientId);
      const res = await this.nativeBridge.signIn();
      const email =
        res.email ?? (await new GoogleDriveRemoteStore(res.accessToken).fetchAccountEmail());
      if (email) {
        await this.tokens.save(res.accessToken, email);
      }
      return { accessToken: res.accessToken, accountEmail: email };
    } catch (error) {
      throw this.mapAndroidError(error);
    }
  }

  async restore(): Promise<DriveAuthSession | null> {
    const cached = await this.tokens.readValid();
    if (cached) {
      return { accessToken: cached.accessToken, accountEmail: cached.accountEmail };
    }

    const serverClientId = getAndroidServerClientId();
    if (!this.nativeBridge || !isValidGoogleOAuthClientId(serverClientId)) {
      return null;
    }

    try {
      await this.ensureInitialized(serverClientId);
      const silent = await this.nativeBridge.signInSilently();
      if (!silent) return null;
      const email =
        silent.email ??
        (await new GoogleDriveRemoteStore(silent.accessToken).fetchAccountEmail()) ??
        (await this.tokens.readAccountEmail());
      if (!email) return null;
      await this.tokens.save(silent.accessToken, email);
      return { accessToken: silent.accessToken, accountEmail: email };
    } catch {
      return null;
    }
  }

  async invalidateCachedSession(): Promise<void> {
    const cached = await this.tokens.readValid();
    await this.tokens.clearAuthorization();
    if (cached && this.nativeBridge) {
      try {
        await this.nativeBridge.clearCachedAccessToken(cached.accessToken);
      } catch {
        // Clearing our local token cache is sufficient.
      }
    }
  }

  async disconnect(): Promise<void> {
    await this.tokens.clear();
    if (this.nativeBridge) {
      try {
        await this.nativeBridge.revokeAccess();
      } catch {
        // Proceed with local disconnect even if offline.
      }
    }
  }

  private async ensureInitialized(webClientId: string): Promise<void> {
    if (this.initialized || !this.nativeBridge) return;
    await this.nativeBridge.configure({
      webClientId,
      scopes: [GOOGLE_DRIVE_APPDATA_SCOPE],
    });
    this.initialized = true;
  }

  private mapAndroidError(error: unknown): DriveAuthError {
    if (error instanceof DriveAuthError) return error;
    const msg = error instanceof Error ? error.message.toLowerCase() : String(error ?? '').toLowerCase();
    if (msg.includes('cancel')) {
      return new DriveAuthError('A autorização do Google Drive foi cancelada.');
    }
    if (msg.includes('developer') || msg.includes('28444') || msg.includes('audience') || msg.includes('10')) {
      return new DriveAuthError(
        'O Google rejeitou a configuração OAuth Android. Confirme o Client ID Web e que o SHA-1 / package do app Android estão no mesmo projeto GCP.',
      );
    }
    return new DriveAuthError(
      'Não foi possível autenticar com o Google. Confira a conta Google do aparelho e a configuração OAuth Android.',
    );
  }
}
