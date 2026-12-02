import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:math';

import 'package:cryptography/cryptography.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../core/security/secret_store.dart';
import '../../finance/data/finance_repository.dart';
import '../../finance/domain/finance_models.dart';
import '../security/sync_cipher.dart';

class DriveSyncConfig {
  const DriveSyncConfig({
    this.clientId = '',
    this.hasClientSecret = false,
    this.isConnected = false,
    this.hasPassphrase = false,
    this.accountEmail,
    this.lastSyncedAt,
  });

  final String clientId;
  final bool hasClientSecret;
  final bool isConnected;
  final bool hasPassphrase;
  final String? accountEmail;
  final String? lastSyncedAt;

  bool get canSync => isConnected && hasPassphrase && clientId.trim().isNotEmpty;
}

class DriveSyncReport {
  const DriveSyncReport({
    required this.downloadedRemote,
    required this.accountsMerged,
    required this.cardsMerged,
    required this.transactionsMerged,
    required this.syncedAt,
  });

  final bool downloadedRemote;
  final int accountsMerged;
  final int cardsMerged;
  final int transactionsMerged;
  final String syncedAt;
}

class DriveSyncService {
  DriveSyncService({
    required FinanceRepository financeRepository,
    required SecretStore secretStore,
    SyncCipher? cipher,
    http.Client? httpClient,
    this.initialPrefs,
  })  : _finance = financeRepository,
        _secrets = secretStore,
        _cipher = cipher ?? SyncCipher(),
        _http = httpClient ?? http.Client();

  static const String _kClientId = 'drive_oauth_client_id';
  static const String _kEmail = 'drive_account_email';
  static const String _kLastSyncedAt = 'drive_last_synced_at';
  static const String _kClientSecretKey = 'osaldo_drive_client_secret';
  static const String _kAccessTokenKey = 'osaldo_drive_access_token';
  static const String _kRefreshTokenKey = 'osaldo_drive_refresh_token';
  static const String _kTokenExpiryKey = 'osaldo_drive_token_expiry';
  static const String _kPassphraseKey = 'osaldo_drive_passphrase';

  static const String _snapshotFileName = 'osaldo_sync_v1.enc';
  static const String _scope = 'https://www.googleapis.com/auth/drive.appdata email';

  static const String _compileTimeClientId =
      String.fromEnvironment('GOOGLE_OAUTH_CLIENT_ID', defaultValue: '');
  static const String _compileTimeClientSecret =
      String.fromEnvironment('GOOGLE_OAUTH_CLIENT_SECRET', defaultValue: '');

  final FinanceRepository _finance;
  final SecretStore _secrets;
  final SyncCipher _cipher;
  final http.Client _http;
  final SharedPreferences? initialPrefs;
  SharedPreferences? _prefs;

  Future<SharedPreferences> _getPrefs() async =>
      _prefs ??= initialPrefs ?? await SharedPreferences.getInstance();

  Future<DriveSyncConfig> loadConfig() async {
    final prefs = await _getPrefs();
    final savedClientId = prefs.getString(_kClientId) ?? _compileTimeClientId;
    final savedSecret = await _secrets.read(_kClientSecretKey);
    final refreshToken = await _secrets.read(_kRefreshTokenKey);
    final accessToken = await _secrets.read(_kAccessTokenKey);
    final passphrase = await _secrets.read(_kPassphraseKey);

    return DriveSyncConfig(
      clientId: savedClientId,
      hasClientSecret:
          (savedSecret != null && savedSecret.isNotEmpty) || _compileTimeClientSecret.isNotEmpty,
      isConnected: (refreshToken != null && refreshToken.isNotEmpty) ||
          (accessToken != null && accessToken.isNotEmpty),
      hasPassphrase: passphrase != null && passphrase.length >= 8,
      accountEmail: prefs.getString(_kEmail),
      lastSyncedAt: prefs.getString(_kLastSyncedAt),
    );
  }

  Future<DriveSyncConfig> saveSettings({
    required String clientId,
    String? clientSecret,
    String? passphrase,
  }) async {
    final prefs = await _getPrefs();
    await prefs.setString(_kClientId, clientId.trim());

    if (clientSecret != null && clientSecret.trim().isNotEmpty) {
      await _secrets.write(_kClientSecretKey, clientSecret.trim());
    }
    if (passphrase != null && passphrase.isNotEmpty) {
      if (passphrase.length < 8) {
        throw SyncCipherException('A senha de sincronização precisa ter pelo menos 8 caracteres.');
      }
      await _secrets.write(_kPassphraseKey, passphrase);
    }

    return loadConfig();
  }

  /// Inicia fluxo OAuth 2.0 + PKCE via servidor loopback local (funciona em Linux, Windows e Android).
  Future<DriveSyncConfig> connectGoogleAccount() async {
    final config = await loadConfig();
    if (config.clientId.trim().isEmpty) {
      throw StateError(
        'Informe o Google OAuth Client ID nas configurações antes de conectar ao Google Drive.',
      );
    }

    final verifier = _generateCodeVerifier();
    final challenge = await _generateCodeChallenge(verifier);
    final state = _generateCodeVerifier(length: 32);

    final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
    final redirectUri = 'http://127.0.0.1:${server.port}/callback';

    final authUri = Uri.https('accounts.google.com', '/o/oauth2/v2/auth', <String, String>{
      'client_id': config.clientId.trim(),
      'redirect_uri': redirectUri,
      'response_type': 'code',
      'scope': _scope,
      'access_type': 'offline',
      'prompt': 'consent',
      'code_challenge': challenge,
      'code_challenge_method': 'S256',
      'state': state,
    });

    final codeCompleter = Completer<String>();
    final subscription = server.listen((HttpRequest req) async {
      if (req.uri.path != '/callback') {
        req.response
          ..statusCode = HttpStatus.notFound
          ..write('Not found');
        await req.response.close();
        return;
      }

      final error = req.uri.queryParameters['error'];
      final returnedState = req.uri.queryParameters['state'];
      final code = req.uri.queryParameters['code'];

      req.response.headers.contentType = ContentType.html;
      if (error != null || code == null || returnedState != state) {
        req.response.write('''
          <html><body style="font-family:sans-serif;padding:40px;background:#f7f4ec;color:#17221c;">
            <h2>Conexão cancelada ou inválida</h2>
            <p>Você pode fechar esta aba e voltar para o O Saldo.</p>
          </body></html>
        ''');
        await req.response.close();
        if (!codeCompleter.isCompleted) {
          codeCompleter.completeError(
            StateError('Autorização do Google cancelada (${error ?? 'estado inválido'}).'),
          );
        }
      } else {
        req.response.write('''
          <html><body style="font-family:sans-serif;padding:40px;background:#f7f4ec;color:#16382b;">
            <h2>Google Drive conectado ao O Saldo!</h2>
            <p>Você já pode fechar esta aba e voltar para o aplicativo.</p>
          </body></html>
        ''');
        await req.response.close();
        if (!codeCompleter.isCompleted) {
          codeCompleter.complete(code);
        }
      }
    });

    try {
      final launched = await launchUrl(authUri, mode: LaunchMode.externalApplication);
      if (!launched) {
        throw StateError('Não foi possível abrir o navegador para autenticar no Google.');
      }

      final code = await codeCompleter.future.timeout(
        const Duration(minutes: 3),
        onTimeout: () => throw TimeoutException(
          'Tempo esgotado aguardando a autorização no navegador.',
        ),
      );

      final clientSecret =
          (await _secrets.read(_kClientSecretKey)) ?? _compileTimeClientSecret;

      final tokenBody = <String, String>{
        'code': code,
        'client_id': config.clientId.trim(),
        'redirect_uri': redirectUri,
        'grant_type': 'authorization_code',
        'code_verifier': verifier,
        if (clientSecret.isNotEmpty) 'client_secret': clientSecret,
      };

      final tokenResp = await _http.post(
        Uri.https('oauth2.googleapis.com', '/token'),
        headers: <String, String>{'Content-Type': 'application/x-www-form-urlencoded'},
        body: tokenBody,
      );

      if (tokenResp.statusCode < 200 || tokenResp.statusCode >= 300) {
        throw StateError('Falha ao trocar código OAuth (HTTP ${tokenResp.statusCode}).');
      }

      final tokenData = jsonDecode(tokenResp.body) as Map<String, dynamic>;
      final accessToken = tokenData['access_token'] as String;
      final refreshToken = tokenData['refresh_token'] as String?;
      final expiresIn = (tokenData['expires_in'] as num?)?.toInt() ?? 3500;
      final expiry =
          DateTime.now().toUtc().add(Duration(seconds: expiresIn - 60)).toIso8601String();

      await _secrets.write(_kAccessTokenKey, accessToken);
      await _secrets.write(_kTokenExpiryKey, expiry);
      if (refreshToken != null && refreshToken.isNotEmpty) {
        await _secrets.write(_kRefreshTokenKey, refreshToken);
      }

      // Busca o e-mail da conta conectada (opcional)
      try {
        final userInfoResp = await _http.get(
          Uri.https('www.googleapis.com', '/oauth2/v2/userinfo'),
          headers: <String, String>{'Authorization': 'Bearer $accessToken'},
        );
        if (userInfoResp.statusCode == 200) {
          final info = jsonDecode(userInfoResp.body) as Map<String, dynamic>;
          final email = info['email'] as String?;
          if (email != null && email.isNotEmpty) {
            final prefs = await _getPrefs();
            await prefs.setString(_kEmail, email);
          }
        }
      } catch (_) {}

      return await loadConfig();
    } finally {
      await subscription.cancel();
      await server.close(force: true);
    }
  }

  Future<void> disconnect() async {
    await _secrets.delete(_kAccessTokenKey);
    await _secrets.delete(_kRefreshTokenKey);
    await _secrets.delete(_kTokenExpiryKey);
    final prefs = await _getPrefs();
    await prefs.remove(_kEmail);
  }

  /// Sincronização bidirecional criptografada com `appDataFolder` do Google Drive.
  Future<DriveSyncReport> syncNow() async {
    final passphrase = await _secrets.read(_kPassphraseKey);
    if (passphrase == null || passphrase.length < 8) {
      throw SyncCipherException(
        'Defina uma senha de sincronização (mín. 8 caracteres) antes de sincronizar.',
      );
    }

    final accessToken = await _getValidAccessToken();
    final existingFileId = await _findSnapshotFileId(accessToken);

    bool downloadedRemote = false;
    int accountsMerged = 0;
    int cardsMerged = 0;
    int transactionsMerged = 0;

    if (existingFileId != null) {
      final encryptedRemote = await _downloadFile(accessToken, existingFileId);
      final decryptedMap = await _cipher.decryptJson(
        encryptedRemote,
        passphrase: passphrase,
      );
      final remoteSnapshot = FinanceSnapshot.fromJson(decryptedMap);
      final merge = await _finance.mergeSnapshot(remoteSnapshot);
      downloadedRemote = true;
      accountsMerged = merge.accountsMerged;
      cardsMerged = merge.cardsMerged;
      transactionsMerged = merge.transactionsMerged;
    }

    // Exporta estado consolidado, criptografa e envia para o Drive
    final mergedSnapshot = await _finance.exportSnapshot();
    final encryptedPayload = await _cipher.encryptJson(
      mergedSnapshot.toJson(),
      passphrase: passphrase,
    );

    if (existingFileId != null) {
      await _updateFile(accessToken, existingFileId, encryptedPayload);
    } else {
      await _createFile(accessToken, encryptedPayload);
    }

    final now = DateTime.now().toUtc().toIso8601String();
    final prefs = await _getPrefs();
    await prefs.setString(_kLastSyncedAt, now);

    return DriveSyncReport(
      downloadedRemote: downloadedRemote,
      accountsMerged: accountsMerged,
      cardsMerged: cardsMerged,
      transactionsMerged: transactionsMerged,
      syncedAt: now,
    );
  }

  /// Exporta backup criptografado local (para sincronização manual ou backup offline).
  Future<String> exportEncryptedBackupString({required String passphrase}) async {
    final snapshot = await _finance.exportSnapshot();
    return _cipher.encryptJson(snapshot.toJson(), passphrase: passphrase);
  }

  Future<({int accountsMerged, int cardsMerged, int transactionsMerged})>
      importEncryptedBackupString(
    String encrypted, {
    required String passphrase,
  }) async {
    final decrypted = await _cipher.decryptJson(encrypted, passphrase: passphrase);
    final snapshot = FinanceSnapshot.fromJson(decrypted);
    return _finance.mergeSnapshot(snapshot);
  }

  Future<String> _getValidAccessToken() async {
    final accessToken = await _secrets.read(_kAccessTokenKey);
    final expiryStr = await _secrets.read(_kTokenExpiryKey);

    if (accessToken != null && accessToken.isNotEmpty && expiryStr != null) {
      final expiry = DateTime.tryParse(expiryStr);
      if (expiry != null && DateTime.now().toUtc().isBefore(expiry)) {
        return accessToken;
      }
    }

    final refreshToken = await _secrets.read(_kRefreshTokenKey);
    final config = await loadConfig();
    if (refreshToken == null || refreshToken.isEmpty || config.clientId.isEmpty) {
      throw StateError('Sessão do Google Drive expirada. Conecte sua conta novamente.');
    }

    final clientSecret =
        (await _secrets.read(_kClientSecretKey)) ?? _compileTimeClientSecret;

    final resp = await _http.post(
      Uri.https('oauth2.googleapis.com', '/token'),
      headers: <String, String>{'Content-Type': 'application/x-www-form-urlencoded'},
      body: <String, String>{
        'client_id': config.clientId.trim(),
        'refresh_token': refreshToken,
        'grant_type': 'refresh_token',
        if (clientSecret.isNotEmpty) 'client_secret': clientSecret,
      },
    );

    if (resp.statusCode < 200 || resp.statusCode >= 300) {
      throw StateError('Não foi possível renovar o acesso ao Google Drive. Reconecte sua conta.');
    }

    final data = jsonDecode(resp.body) as Map<String, dynamic>;
    final newToken = data['access_token'] as String;
    final expiresIn = (data['expires_in'] as num?)?.toInt() ?? 3500;
    final expiry =
        DateTime.now().toUtc().add(Duration(seconds: expiresIn - 60)).toIso8601String();

    await _secrets.write(_kAccessTokenKey, newToken);
    await _secrets.write(_kTokenExpiryKey, expiry);
    return newToken;
  }

  Future<String?> _findSnapshotFileId(String accessToken) async {
    final uri = Uri.https('www.googleapis.com', '/drive/v3/files', <String, String>{
      'spaces': 'appDataFolder',
      'q': "name = '$_snapshotFileName' and trashed = false",
      'fields': 'files(id, modifiedTime)',
      'pageSize': '1',
    });

    final resp = await _http.get(
      uri,
      headers: <String, String>{'Authorization': 'Bearer $accessToken'},
    );
    if (resp.statusCode < 200 || resp.statusCode >= 300) {
      throw StateError('Erro ao consultar o Google Drive (HTTP ${resp.statusCode}).');
    }

    final data = jsonDecode(resp.body) as Map<String, dynamic>;
    final files = (data['files'] as List<dynamic>? ?? <dynamic>[]);
    if (files.isEmpty) return null;
    return (files.first as Map<String, dynamic>)['id'] as String?;
  }

  Future<String> _downloadFile(String accessToken, String fileId) async {
    final uri = Uri.https(
      'www.googleapis.com',
      '/drive/v3/files/$fileId',
      <String, String>{'alt': 'media'},
    );
    final resp = await _http.get(
      uri,
      headers: <String, String>{'Authorization': 'Bearer $accessToken'},
    );
    if (resp.statusCode < 200 || resp.statusCode >= 300) {
      throw StateError('Erro ao baixar snapshot do Drive (HTTP ${resp.statusCode}).');
    }
    return utf8.decode(resp.bodyBytes);
  }

  Future<void> _createFile(String accessToken, String content) async {
    const boundary = 'osaldo_drive_boundary_v1';
    final metadata = jsonEncode(<String, Object?>{
      'name': _snapshotFileName,
      'parents': <String>['appDataFolder'],
      'mimeType': 'application/json',
    });

    final body = '--$boundary\r\n'
        'Content-Type: application/json; charset=UTF-8\r\n\r\n'
        '$metadata\r\n'
        '--$boundary\r\n'
        'Content-Type: application/json\r\n\r\n'
        '$content\r\n'
        '--$boundary--';

    final uri = Uri.https(
      'www.googleapis.com',
      '/upload/drive/v3/files',
      <String, String>{'uploadType': 'multipart'},
    );

    final resp = await _http.post(
      uri,
      headers: <String, String>{
        'Authorization': 'Bearer $accessToken',
        'Content-Type': 'multipart/related; boundary=$boundary',
      },
      body: utf8.encode(body),
    );
    if (resp.statusCode < 200 || resp.statusCode >= 300) {
      throw StateError('Erro ao criar arquivo de sync no Drive (HTTP ${resp.statusCode}).');
    }
  }

  Future<void> _updateFile(String accessToken, String fileId, String content) async {
    final uri = Uri.https(
      'www.googleapis.com',
      '/upload/drive/v3/files/$fileId',
      <String, String>{'uploadType': 'media'},
    );
    final resp = await _http.patch(
      uri,
      headers: <String, String>{
        'Authorization': 'Bearer $accessToken',
        'Content-Type': 'application/json; charset=UTF-8',
      },
      body: utf8.encode(content),
    );
    if (resp.statusCode < 200 || resp.statusCode >= 300) {
      throw StateError('Erro ao atualizar snapshot no Drive (HTTP ${resp.statusCode}).');
    }
  }

  String _generateCodeVerifier({int length = 64}) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
    final rnd = Random.secure();
    return List<String>.generate(length, (_) => chars[rnd.nextInt(chars.length)]).join();
  }

  Future<String> _generateCodeChallenge(String verifier) async {
    final hash = await Sha256().hash(utf8.encode(verifier));
    return base64UrlEncode(hash.bytes).replaceAll('=', '');
  }
}
