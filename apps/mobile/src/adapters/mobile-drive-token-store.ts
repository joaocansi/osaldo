import { SYNC_SECRET_KEYS, type SecretStoreAdapter } from '@saldo/core';

export interface AndroidDriveAuthorization {
  accessToken: string;
  accountEmail: string;
  savedAtMs: number;
}

const MAX_TOKEN_AGE_MS = 50 * 60 * 1000;

/**
 * Port of Flutter's `AndroidDriveTokenStore` caching Google Sign-In OAuth access tokens
 * for up to 50 minutes inside the platform `SecretStoreAdapter`.
 */
export class MobileDriveTokenStore {
  constructor(private readonly secrets: SecretStoreAdapter) {}

  async save(accessToken: string, accountEmail: string): Promise<void> {
    if (!accessToken || !accountEmail) return;
    await Promise.all([
      this.secrets.setSecret(
        SYNC_SECRET_KEYS.driveAndroidAuthorization,
        JSON.stringify({
          access_token: accessToken,
          account_email: accountEmail,
          saved_at: Date.now(),
        }),
      ),
      this.secrets.setSecret(SYNC_SECRET_KEYS.driveAndroidAccountEmail, accountEmail),
    ]);
  }

  async readValid(): Promise<AndroidDriveAuthorization | null> {
    const raw = await this.secrets.getSecret(SYNC_SECRET_KEYS.driveAndroidAuthorization);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as {
        access_token?: unknown;
        account_email?: unknown;
        saved_at?: unknown;
      };
      if (
        typeof parsed.access_token !== 'string' ||
        parsed.access_token.length === 0 ||
        parsed.access_token.length > 8192 ||
        typeof parsed.account_email !== 'string' ||
        parsed.account_email.length === 0 ||
        parsed.account_email.length > 320 ||
        typeof parsed.saved_at !== 'number'
      ) {
        await this.clearAuthorization();
        return null;
      }
      const age = Date.now() - parsed.saved_at;
      if (age < 0 || age >= MAX_TOKEN_AGE_MS) {
        await this.clearAuthorization();
        return null;
      }
      return {
        accessToken: parsed.access_token,
        accountEmail: parsed.account_email,
        savedAtMs: parsed.saved_at,
      };
    } catch {
      await this.clearAuthorization();
      return null;
    }
  }

  async readAccountEmail(): Promise<string | null> {
    const email = await this.secrets.getSecret(SYNC_SECRET_KEYS.driveAndroidAccountEmail);
    return email && email.length <= 320 ? email : null;
  }

  async clearAuthorization(): Promise<void> {
    await this.secrets.deleteSecret(SYNC_SECRET_KEYS.driveAndroidAuthorization);
  }

  async clear(): Promise<void> {
    await Promise.all([
      this.clearAuthorization(),
      this.secrets.deleteSecret(SYNC_SECRET_KEYS.driveAndroidAccountEmail),
    ]);
  }
}
