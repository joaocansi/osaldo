import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronRight, Moon, Settings, Sparkles, Sun } from 'lucide-react-native';
import { addMonthsToKey, formatShortMonthLabel } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import { triggerSelectionHaptic } from '../../../adapters/mobile-haptics';
import { ModernSaldoMark } from '../ui/ModernSaldoMark';

/**
 * Persistent edge-to-edge top bar for Modern Mobile:
 * respects Android status bar & camera cutout via `useSafeAreaInsets()`.
 */
export function ModernMobileHeader({
  p,
  month,
  settingsActive,
  assistantActive,
  onChangeMonth,
  onToggleTheme,
  onOpenAssistant,
  onOpenSettings,
}: {
  p: ModernPalette;
  month: string;
  settingsActive: boolean;
  assistantActive: boolean;
  onChangeMonth: (next: string) => void;
  onToggleTheme: () => void;
  onOpenAssistant: () => void;
  onOpenSettings: () => void;
}) {
  const insets = useSafeAreaInsets();
  const ripple = { color: p.dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.08)' };

  return (
    <View
      style={[
        styles.outer,
        {
          paddingTop: insets.top,
          backgroundColor: p.surface,
          borderBottomColor: p.border,
        },
      ]}
    >
      <View style={styles.bar}>
        <View style={styles.brand}>
          <ModernSaldoMark size={26} />
          <Text style={[styles.brandText, { color: p.ink }]}>Saldo</Text>
        </View>

        <View style={[styles.monthPill, { backgroundColor: p.surfaceAlt, borderColor: p.border }]}>
          <Pressable
            android_ripple={ripple}
            onPress={() => {
              triggerSelectionHaptic();
              onChangeMonth(addMonthsToKey(month, -1));
            }}
            style={({ pressed }) => [styles.stepHit, { opacity: pressed ? 0.65 : 1 }]}
          >
            <ChevronLeft size={14} color={p.ink} />
          </Pressable>
          <Text numberOfLines={1} style={[styles.monthLabel, { color: p.ink }]}>
            {formatShortMonthLabel(month)}
          </Text>
          <Pressable
            android_ripple={ripple}
            onPress={() => {
              triggerSelectionHaptic();
              onChangeMonth(addMonthsToKey(month, 1));
            }}
            style={({ pressed }) => [styles.stepHit, { opacity: pressed ? 0.65 : 1 }]}
          >
            <ChevronRight size={14} color={p.ink} />
          </Pressable>
        </View>

        <View style={styles.actions}>
          <Pressable
            accessibilityLabel={p.dark ? 'Modo claro' : 'Modo escuro'}
            android_ripple={ripple}
            onPress={() => {
              triggerSelectionHaptic();
              onToggleTheme();
            }}
            style={({ pressed }) => [
              styles.iconBtn,
              { backgroundColor: p.surfaceAlt, borderColor: p.border, opacity: pressed ? 0.72 : 1 },
            ]}
          >
            {p.dark ? <Sun size={15} color={p.ink} /> : <Moon size={15} color={p.ink} />}
          </Pressable>
          <Pressable
            accessibilityLabel="Assistente"
            android_ripple={ripple}
            onPress={() => {
              triggerSelectionHaptic();
              onOpenAssistant();
            }}
            style={({ pressed }) => [
              styles.iconBtn,
              {
                backgroundColor: assistantActive ? p.primary : p.surfaceAlt,
                borderColor: assistantActive ? p.primary : p.border,
                opacity: pressed ? 0.72 : 1,
              },
            ]}
          >
            <Sparkles size={15} color={assistantActive ? p.onPrimary : p.ink} />
          </Pressable>
          <Pressable
            accessibilityLabel="Configurações"
            android_ripple={ripple}
            onPress={() => {
              triggerSelectionHaptic();
              onOpenSettings();
            }}
            style={({ pressed }) => [
              styles.iconBtn,
              {
                backgroundColor: settingsActive ? p.primary : p.surfaceAlt,
                borderColor: settingsActive ? p.primary : p.border,
                opacity: pressed ? 0.72 : 1,
              },
            ]}
          >
            <Settings size={15} color={settingsActive ? p.onPrimary : p.ink} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    borderBottomWidth: 1,
  },
  bar: {
    height: 54,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandText: {
    fontSize: 16.5,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  monthPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    height: 32,
    paddingHorizontal: 4,
    gap: 2,
    overflow: 'hidden',
  },
  stepHit: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    minWidth: 62,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
