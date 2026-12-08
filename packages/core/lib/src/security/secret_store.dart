abstract interface class SecretStore {
  Future<String?> read(String key);
  Future<void> write(String key, String value);
  Future<void> delete(String key);
}

class SecretKeys {
  const SecretKeys._();

  static const aiApiKey = 'verde.ai.api_key';
  static const driveCredentials = 'verde.drive.oauth_credentials';
  static const driveAndroidAuthorization = 'verde.drive.android_authorization';
  static const driveAndroidAccountEmail = 'verde.drive.android_account_email';
  static const syncEncryptionKey = 'verde.sync.encryption_key';
}
