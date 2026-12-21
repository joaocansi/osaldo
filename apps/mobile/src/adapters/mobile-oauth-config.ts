import { isValidGoogleOAuthClientId } from '@saldo/core';

/**
 * Resolves the Android Web Client ID (`GOOGLE_ANDROID_SERVER_CLIENT_ID`)
 * matching Flutter's Android Google Sign-In configuration.
 */
export function getAndroidServerClientId(): string {
  const fromEnv =
    typeof process !== 'undefined' && process.env?.GOOGLE_ANDROID_SERVER_CLIENT_ID
      ? process.env.GOOGLE_ANDROID_SERVER_CLIENT_ID
      : '';
  return fromEnv.trim();
}

export function isMobileDriveOAuthConfigured(): boolean {
  return isValidGoogleOAuthClientId(getAndroidServerClientId());
}
