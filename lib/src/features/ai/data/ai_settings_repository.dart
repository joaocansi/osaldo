import 'package:shared_preferences/shared_preferences.dart';

import '../../../core/security/secret_store.dart';
import '../domain/ai_models.dart';

class AiSettingsRepository {
  AiSettingsRepository({
    required this.secretStore,
    this.initialPrefs,
  });

  static const String _kPreset = 'ai_provider_preset';
  static const String _kBaseUrl = 'ai_base_url';
  static const String _kModel = 'ai_model';
  static const String _kAutoExecute = 'ai_auto_execute';
  static const String _kApiKeySecret = 'osaldo_ai_api_key';

  final SecretStore secretStore;
  final SharedPreferences? initialPrefs;
  SharedPreferences? _prefs;

  Future<SharedPreferences> _getPrefs() async {
    return _prefs ??= initialPrefs ?? await SharedPreferences.getInstance();
  }

  Future<AiConfig> loadConfig() async {
    final prefs = await _getPrefs();
    final preset = AiProviderPreset.fromCode(prefs.getString(_kPreset));
    final baseUrl = prefs.getString(_kBaseUrl) ?? preset.defaultBaseUrl;
    final model = prefs.getString(_kModel) ?? preset.defaultModel;
    final autoExecute = prefs.getBool(_kAutoExecute) ?? true;
    final apiKey = await secretStore.read(_kApiKeySecret);

    return AiConfig(
      preset: preset,
      baseUrl: baseUrl,
      model: model,
      autoExecute: autoExecute,
      hasApiKey: apiKey != null && apiKey.trim().isNotEmpty,
    );
  }

  Future<String?> loadApiKey() async {
    final key = await secretStore.read(_kApiKeySecret);
    if (key == null || key.trim().isEmpty) return null;
    return key.trim();
  }

  Future<AiConfig> saveConfig({
    required AiProviderPreset preset,
    required String baseUrl,
    required String model,
    required bool autoExecute,
    String? apiKey,
    bool clearApiKey = false,
  }) async {
    final prefs = await _getPrefs();
    final cleanBaseUrl = baseUrl.trim().replaceAll(RegExp(r'/+$'), '');
    final cleanModel = model.trim();

    await prefs.setString(_kPreset, preset.code);
    await prefs.setString(
      _kBaseUrl,
      cleanBaseUrl.isEmpty ? preset.defaultBaseUrl : cleanBaseUrl,
    );
    await prefs.setString(
      _kModel,
      cleanModel.isEmpty ? preset.defaultModel : cleanModel,
    );
    await prefs.setBool(_kAutoExecute, autoExecute);

    if (clearApiKey) {
      await secretStore.delete(_kApiKeySecret);
    } else if (apiKey != null && apiKey.trim().isNotEmpty) {
      await secretStore.write(_kApiKeySecret, apiKey.trim());
    }

    return loadConfig();
  }
}
