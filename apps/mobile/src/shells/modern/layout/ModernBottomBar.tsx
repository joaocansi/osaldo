import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Home,
  Landmark,
  LayoutGrid,
  Mic,
  Plus,
  ReceiptText,
} from 'lucide-react-native';
import type { ModernPalette } from '@saldo/design-tokens';
import { triggerImpactHaptic, triggerSelectionHaptic } from '../../../adapters/mobile-haptics';

export type ModernMobileTabId = 'home' | 'extrato' | 'accounts' | 'more';
type VoiceState = 'idle' | 'listening' | 'processing';

/**
 * Edge-to-edge Option 1 Modern Mobile Bottom Bar with Android nav bar safe-area insets,
 * Material ripple feedback, and haptic response on tabs & central `+`/Mic FAB.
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
  const insets = useSafeAreaInsets();
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const heldRef = useRef(false);
  const ripple = { color: p.dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.08)' };

  const handleLongPress = () => {
    if (!voiceEnabled) return;
    heldRef.current = true;
    triggerImpactHaptic();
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
    triggerImpactHaptic();
    onTapQuickAction();
  };

  const renderItem = (id: ModernMobileTabId, label: string, Icon: typeof Home) => {
    const isAct = active === id;
    const color = isAct ? p.ink : p.muted;
    return (
      <Pressable
        key={id}
        android_ripple={ripple}
        onPress={() => {
          triggerSelectionHaptic();
          onSelect(id);
        }}
        style={({ pressed }) => [styles.navBtn, { opacity: pressed ? 0.72 : 1 }]}
      >
        <View
          style={[
            styles.iconPill,
            { backgroundColor: isAct ? p.surfaceAlt : 'transparent' },
          ]}
        >
          <Icon size={18} color={color} strokeWidth={isAct ? 2.3 : 1.75} />
        </View>
        <Text style={[styles.navText, { color, fontWeight: isAct ? '800' : '500' }]}>
          {label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View
      style={[
        styles.outer,
        {
          paddingBottom: insets.bottom,
          backgroundColor: p.surface,
          borderTopColor: p.border,
        },
      ]}
    >
      <View style={styles.bar}>
        {renderItem('home', 'Início', Home)}
        {renderItem('extrato', 'Extrato', ReceiptText)}

        <View style={styles.centerWrap}>
          <Pressable
            accessibilityLabel="Novo lançamento"
            android_ripple={{ color: 'rgba(255,255,255,0.24)', borderless: true }}
            delayLongPress={220}
            onPress={handlePress}
            onLongPress={handleLongPress}
            onPressOut={handlePressOut}
            style={({ pressed }) => [
              styles.fab,
              {
                backgroundColor:
                  voiceState === 'listening'
                    ? p.red
                    : voiceState === 'processing'
                      ? p.blue
                      : p.primary,
                borderColor: p.bg,
                transform: [{ scale: pressed ? 0.94 : 1 }],
              },
            ]}
          >
            {voiceState === 'processing' ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : voiceState === 'listening' ? (
              <Mic size={22} color="#FFFFFF" />
            ) : (
              <Plus size={24} color={p.onPrimary} strokeWidth={2.5} />
            )}
          </Pressable>
        </View>

        {renderItem('accounts', 'Carteira', Landmark)}
        {renderItem('more', 'Mais', LayoutGrid)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    borderTopWidth: 1,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 6,
    paddingBottom: 6,
    paddingHorizontal: 6,
    height: 62,
  },
  navBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  iconPill: {
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: 999,
  },
  navText: { fontSize: 10.5 },
  centerWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fab: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -20,
    elevation: 4,
  },
});
