class AISettings {
  const AISettings({
    this.provider = 'openai',
    this.endpoint = 'https://api.openai.com/v1',
    this.model = 'gpt-4.1-mini',
    this.quickEntryMode = 'manual',
    this.longPressSwitchesQuickEntry = true,
    this.voiceEnabled = true,
    this.autoStopVoiceOnSilence = true,
    this.voiceSilenceDelayMs = 1800,
  });

  factory AISettings.fromJson(Map<String, dynamic>? json) {
    if (json == null) return const AISettings();
    final rawMode = json['quickEntryMode'] as String?;
    final rawDelay = json['voiceSilenceDelayMs'] as int?;
    final delayMs = rawDelay == null ? 1800 : rawDelay.clamp(800, 4000);
    return AISettings(
      provider: json['provider'] as String? ?? 'openai',
      endpoint: json['endpoint'] as String? ?? 'https://api.openai.com/v1',
      model: json['model'] as String? ?? 'gpt-4.1-mini',
      quickEntryMode: rawMode == 'ai' ? 'ai' : 'manual',
      longPressSwitchesQuickEntry:
          json['longPressSwitchesQuickEntry'] as bool? ?? true,
      voiceEnabled: json['voiceEnabled'] as bool? ?? true,
      autoStopVoiceOnSilence: json['autoStopVoiceOnSilence'] as bool? ?? true,
      voiceSilenceDelayMs: delayMs,
    );
  }

  final String provider;
  final String endpoint;
  final String model;

  /// Primary action for the central/main register button: `'manual'` or `'ai'`.
  final String quickEntryMode;

  /// When true, long-pressing the central mobile button opens the alternate mode.
  final bool longPressSwitchesQuickEntry;

  /// When false, hides microphone capture and uses AI strictly via text chat.
  final bool voiceEnabled;

  /// When true, automatically finishes recording after trailing silence.
  final bool autoStopVoiceOnSilence;

  /// Silence duration in milliseconds before auto-stopping after speech.
  final int voiceSilenceDelayMs;

  bool get isAIQuickEntry => quickEntryMode == 'ai';

  Duration get voiceSilenceDelay =>
      Duration(milliseconds: voiceSilenceDelayMs.clamp(800, 4000));

  AISettings copyWith({
    String? provider,
    String? endpoint,
    String? model,
    String? quickEntryMode,
    bool? longPressSwitchesQuickEntry,
    bool? voiceEnabled,
    bool? autoStopVoiceOnSilence,
    int? voiceSilenceDelayMs,
  }) => AISettings(
    provider: provider ?? this.provider,
    endpoint: endpoint ?? this.endpoint,
    model: model ?? this.model,
    quickEntryMode: quickEntryMode ?? this.quickEntryMode,
    longPressSwitchesQuickEntry:
        longPressSwitchesQuickEntry ?? this.longPressSwitchesQuickEntry,
    voiceEnabled: voiceEnabled ?? this.voiceEnabled,
    autoStopVoiceOnSilence:
        autoStopVoiceOnSilence ?? this.autoStopVoiceOnSilence,
    voiceSilenceDelayMs: voiceSilenceDelayMs ?? this.voiceSilenceDelayMs,
  );

  Map<String, dynamic> toJson() => {
    'provider': provider,
    'endpoint': endpoint,
    'model': model,
    'quickEntryMode': quickEntryMode,
    'longPressSwitchesQuickEntry': longPressSwitchesQuickEntry,
    'voiceEnabled': voiceEnabled,
    'autoStopVoiceOnSilence': autoStopVoiceOnSilence,
    'voiceSilenceDelayMs': voiceSilenceDelayMs,
  };
}

class SyncSettings {
  const SyncSettings({
    this.enabled = false,
    this.autoSync = true,
    this.accountEmail,
  });

  factory SyncSettings.fromJson(Map<String, dynamic>? json) => SyncSettings(
    enabled: json?['enabled'] as bool? ?? false,
    autoSync: json?['autoSync'] as bool? ?? true,
    accountEmail: json?['accountEmail'] as String?,
  );

  final bool enabled;
  final bool autoSync;
  final String? accountEmail;

  SyncSettings copyWith({
    bool? enabled,
    bool? autoSync,
    String? accountEmail,
    bool clearAccount = false,
  }) => SyncSettings(
    enabled: enabled ?? this.enabled,
    autoSync: autoSync ?? this.autoSync,
    accountEmail: clearAccount ? null : accountEmail ?? this.accountEmail,
  );

  Map<String, dynamic> toJson() => {
    'enabled': enabled,
    'autoSync': autoSync,
    'accountEmail': accountEmail,
  };
}
