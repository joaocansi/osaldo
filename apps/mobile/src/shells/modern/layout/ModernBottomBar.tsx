import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ModernPalette } from '@saldo/design-tokens';

export type ModernMobileTabId = 'home' | 'extrato' | 'accounts' | 'more';
type VoiceState = 'idle' | 'listening' | 'processing';

/**
 * Approved Option 1 Modern Mobile Bottom Bar:
 * - Tap central button to open Quick Action Sheet (+ Despesa, + Receita, Transferir, Conta, Cartão)
 * - Hold central button to talk directly (live listening indicator -> release -> inline loading spinner)
 */
export function ModernBottomBar({
  p,
  active,
  voiceEnabled,
  onSelect,
  onTapQuickAction,
  onVoiceProcessed,
}: {
  p: ModernPalette;
  active: ModernMobileTabId;
  voiceEnabled: boolean;
  onSelect: (id: ModernMobileTabId) => void;
  onTapQuickAction: () => void;
  onVoiceProcessed: () => void;
}) {
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const heldRef = useRef(false);

  const handleLongPress = () => {
    if (!voiceEnabled) return;
    heldRef.current = true;
    setVoiceState('listening');
  };

  const handlePressOut = () => {
    if (!heldRef.current) return;
    heldRef.current = false;
    setVoiceState('processing');
    setTimeout(() => {
      setVoiceState('idle');
      onVoiceProcessed();
    }, 900);
  };

  const handlePress = () => {
    if (voiceState !== 'idle') return;
    onTapQuickAction();
  };

  return (
    <View style={[styles.bar, { backgroundColor: p.surface, borderTopColor: p.border }]}>
      <Pressable onPress={() => onSelect('home')} style={styles.navBtn}>
        <Text style={[styles.navText, { color: active === 'home' ? p.ink : p.muted, fontWeight: active === 'home' ? '800' : '500' }]}>
          Início
        </Text>
      </Pressable>
      <Pressable onPress={() => onSelect('extrato')} style={styles.navBtn}>
        <Text style={[styles.navText, { color: active === 'extrato' ? p.ink : p.muted, fontWeight: active === 'extrato' ? '800' : '500' }]}>
          Extrato
        </Text>
      </Pressable>

      <Pressable
        delayLongPress={220}
        onPress={handlePress}
        onLongPress={handleLongPress}
        onPressOut={handlePressOut}
        style={[
          styles.fab,
          {
            backgroundColor:
              voiceState === 'listening' ? p.red : voiceState === 'processing' ? p.blue : p.primary,
            borderColor: p.bg,
          },
        ]}
      >
        {voiceState === 'processing' ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <Text style={{ color: voiceState === 'idle' ? p.onPrimary : '#FFFFFF', fontSize: 20, fontWeight: '800' }}>
            {voiceState === 'listening' ? '●' : '+'}
          </Text>
        )}
      </Pressable>

      <Pressable onPress={() => onSelect('accounts')} style={styles.navBtn}>
        <Text style={[styles.navText, { color: active === 'accounts' ? p.ink : p.muted, fontWeight: active === 'accounts' ? '800' : '500' }]}>
          Carteira
        </Text>
      </Pressable>
      <Pressable onPress={() => onSelect('more')} style={styles.navBtn}>
        <Text style={[styles.navText, { color: active === 'more' ? p.ink : p.muted, fontWeight: active === 'more' ? '800' : '500' }]}>
          Mais
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  navBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 4 },
  navText: { fontSize: 11.5 },
  fab: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -18,
  },
});
