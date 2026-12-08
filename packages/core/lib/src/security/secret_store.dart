abstract interface class SecretStore {
  Future<String?> read(String key);
  Future<void> write(String key, String value);
  Future<void> delete(String key);
}

class SecretKeys {
  const SecretKeys._();

  static const aiApiKey = 'osaldo.ai.api_key';
  static const driveCredentials = 'osaldo.drive.oauth_credentials';
  static const driveAndroidAuthorization = 'osaldo.drive.android_authorization';
  static const driveAndroidAccountEmail = 'osaldo.drive.android_account_email';
  static const syncEncryptionKey = 'osaldo.sync.encryption_key';
}
