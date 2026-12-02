import 'dart:convert';
import 'dart:math';

import 'package:cryptography/cryptography.dart';

class SyncCipherException implements Exception {
  SyncCipherException(this.message);
  final String message;

  @override
  String toString() => message;
}

/// Criptografia ponta-a-ponta (Zero-Knowledge) usando PBKDF2-HMAC-SHA256 + AES-256-GCM.
class SyncCipher {
  static const int _iterations = 120000;
  static const int _saltLength = 16;
  static const int _nonceLength = 12;

  final AesGcm _aesGcm = AesGcm.with256bits();
  final Random _random = Random.secure();

  Future<String> encryptJson(
    Map<String, Object?> payload, {
    required String passphrase,
  }) async {
    if (passphrase.length < 8) {
      throw SyncCipherException(
        'A senha de sincronização precisa ter pelo menos 8 caracteres.',
      );
    }

    final salt = _randomBytes(_saltLength);
    final nonce = _randomBytes(_nonceLength);
    final key = await _deriveKey(passphrase: passphrase, salt: salt, iterations: _iterations);

    final clearBytes = utf8.encode(jsonEncode(payload));
    final secretBox = await _aesGcm.encrypt(
      clearBytes,
      secretKey: key,
      nonce: nonce,
    );

    final envelope = <String, Object?>{
      'version': 1,
      'alg': 'AES-256-GCM',
      'kdf': 'PBKDF2-HMAC-SHA256',
      'iterations': _iterations,
      'salt': base64Encode(salt),
      'nonce': base64Encode(secretBox.nonce),
      'cipherText': base64Encode(secretBox.cipherText),
      'mac': base64Encode(secretBox.mac.bytes),
    };

    return jsonEncode(envelope);
  }

  Future<Map<String, dynamic>> decryptJson(
    String encryptedEnvelope, {
    required String passphrase,
  }) async {
    try {
      final map = jsonDecode(encryptedEnvelope) as Map<String, dynamic>;
      final iterations = (map['iterations'] as num?)?.toInt() ?? _iterations;
      final salt = base64Decode(map['salt'] as String);
      final nonce = base64Decode(map['nonce'] as String);
      final cipherText = base64Decode(map['cipherText'] as String);
      final macBytes = base64Decode(map['mac'] as String);

      final key = await _deriveKey(
        passphrase: passphrase,
        salt: salt,
        iterations: iterations,
      );

      final clearBytes = await _aesGcm.decrypt(
        SecretBox(cipherText, nonce: nonce, mac: Mac(macBytes)),
        secretKey: key,
      );

      return jsonDecode(utf8.decode(clearBytes)) as Map<String, dynamic>;
    } on SecretBoxAuthenticationError {
      throw SyncCipherException(
        'Senha de sincronização incorreta ou arquivo corrompido.',
      );
    } catch (e) {
      if (e is SyncCipherException) rethrow;
      throw SyncCipherException('Não foi possível descriptografar o snapshot do Drive.');
    }
  }

  Future<SecretKey> _deriveKey({
    required String passphrase,
    required List<int> salt,
    required int iterations,
  }) async {
    final pbkdf2 = Pbkdf2(
      macAlgorithm: Hmac.sha256(),
      iterations: iterations,
      bits: 256,
    );
    return pbkdf2.deriveKey(
      secretKey: SecretKey(utf8.encode(passphrase)),
      nonce: salt,
    );
  }

  List<int> _randomBytes(int length) {
    return List<int>.generate(length, (_) => _random.nextInt(256));
  }
}
