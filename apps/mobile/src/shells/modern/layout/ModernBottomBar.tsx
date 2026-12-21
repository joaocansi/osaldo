import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Home,
  Landmark,
  LayoutGrid,
  Mic,
  Plus,
  ReceiptText,
} from 'lucide-react-native';
import type { ModernPalette } from '@saldo/design-tokens';

export type ModernMobileTabId = 'home' | 'extrato' | 'accounts' | 'more';
type VoiceState = 'idle' | 'listening' | 'processing';

/**
 * Approved Option 1 Modern Mobile Bottom Bar with crisp lucide vector icons:
 * - Início · Extrato · Center elevated `+`/Mic FAB · Carteira · Mais
 * - Tap central button for Quick Action Sheet; hold to talk when voice is enabled.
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

  const renderItem = (id: ModernMobileTabId, label: string, Icon: typeof Home) => {
    const isAct = active === id;
    const color = isAct ? p.ink : p.muted;
    return (
      <Pressable key={id} onPress={() => onSelect(id)} style={styles.navBtn}>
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
    <View style={[styles.bar, { backgroundColor: p.surface, borderTopColor: p.border }]}>
      {renderItem('home', 'Início', Home)}
      {renderItem('extrato', 'Extrato', ReceiptText)}

      <View style={styles.centerWrap}>
        <Pressable
          accessibilityLabel="Novo lançamento"
          delayLongPress={220}
          onPress={handlePress}
          onLongPress={handleLongPress}
          onPressOut={handlePressOut}
          style={[
            styles.fab,
            {
              backgroundColor:
                voiceState === 'listening'
                  ? p.red
                  : voiceState === 'processing'
                    ? p.blue
                    : p.primary,
              borderColor: p.bg,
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
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: 6,
    paddingBottom: 8,
    paddingHorizontal: 6,
    height: 64,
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
  },
});
