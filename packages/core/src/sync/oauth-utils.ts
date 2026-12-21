/** Google Drive private application data folder scope (zero access to user Drive files). */
export const GOOGLE_DRIVE_APPDATA_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
export const GOOGLE_OAUTH_AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
export const GOOGLE_OAUTH_TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';

/** Wire-compatible file name inside Google Drive `appDataFolder` shared with Flutter builds. */
export const DRIVE_SYNC_FILE_NAME = 'osaldo-sync-v1.bin';

/** SecretStore keys mirroring Flutter's `SecretKeys`. */
export const SYNC_SECRET_KEYS = {
  driveCredentials: 'osaldo.drive.credentials',
  driveAndroidAuthorization: 'osaldo.drive.android.authorization',
  driveAndroidAccountEmail: 'osaldo.drive.android.account_email',
  syncEncryptionKey: 'osaldo.sync.encryption_key',
} as const;

const GOOGLE_CLIENT_ID_REGEX = /^\d+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/;

/** Validates standard Google OAuth 2.0 Client ID format (`<digits>-<token>.apps.googleusercontent.com`). */
export function isValidGoogleOAuthClientId(value: string): boolean {
  return GOOGLE_CLIENT_ID_REGEX.test(value.trim());
}

/** Domain exception thrown on OAuth authentication or configuration failures. */
export class DriveAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DriveAuthError';
  }
}

/**
 * Translates Google Desktop OAuth error codes/exceptions into clear pt-BR messages,
 * matching Flutter's `DesktopOAuthErrorMapper`.
 */
export function mapDesktopOAuthError(errorOrCode: unknown): DriveAuthError {
  if (errorOrCode instanceof DriveAuthError) return errorOrCode;
  const raw =
    typeof errorOrCode === 'string'
      ? errorOrCode
      : errorOrCode instanceof Error
        ? errorOrCode.message
        : String(errorOrCode ?? '');
  const lower = raw.toLowerCase();

  if (lower.includes('invalid_client') || lower.includes('unauthorized_client')) {
    return new DriveAuthError(
      'O Google recusou as credenciais OAuth do Desktop. Confirme o Client ID do tipo "App para computador" e o GOOGLE_DESKTOP_CLIENT_SECRET.',
    );
  }
  if (lower.includes('invalid_grant')) {
    return new DriveAuthError(
      'O código de autorização expirou, já foi usado ou pertence a outro Client ID. Tente conectar novamente.',
    );
  }
  if (lower.includes('access_denied')) {
    return new DriveAuthError('A autorização do Google Drive foi cancelada ou negada.');
  }
  if (lower.includes('redirect_uri_mismatch')) {
    return new DriveAuthError(
      'O Client ID não aceita callback loopback local. Use uma credencial OAuth do tipo "App para computador".',
    );
  }
  if (lower.includes('state')) {
    return new DriveAuthError(
      'A resposta de segurança do Google não corresponde à solicitação. Feche abas antigas e tente novamente.',
    );
  }
  if (lower.includes('timeout') || lower.includes('expirou')) {
    return new DriveAuthError('A autorização expirou. Volte ao aplicativo e tente novamente.');
  }
  if (lower.includes('network') || lower.includes('enotfound') || lower.includes('fetch')) {
    return new DriveAuthError('Sem conexão ao trocar a autorização com o Google.');
  }
  return new DriveAuthError(raw || 'Não foi possível concluir a autorização com o Google.');
}
