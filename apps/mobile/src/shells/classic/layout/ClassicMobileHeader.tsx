import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronRight, Moon, Settings, Sun } from 'lucide-react-native';
import { addMonthsToKey, formatShortMonthLabel } from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { triggerSelectionHaptic } from '../../../adapters/mobile-haptics';
import { ClassicSaldoMark } from '../ui/ClassicSaldoMark';

/**
 * Persistent edge-to-edge top bar for Ledger Classic Mobile:
 * respects Android status bar & camera cutout via `useSafeAreaInsets()`.
 */
export function ClassicMobileHeader({
  p,
  month,
  settingsActive,
  onChangeMonth,
  onToggleTheme,
  onOpenSettings,
}: {
  p: ClassicPalette;
  month: string;
  settingsActive: boolean;
  onChangeMonth: (next: string) => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
}) {
  const insets = useSafeAreaInsets();
  const ripple = { color: p.dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.1)', borderless: false };

  return (
    <View
      style={[
        styles.outer,
        {
          paddingTop: insets.top,
          backgroundColor: p.chrome,
          borderBottomColor: p.border,
        },
      ]}
    >
      <View style={styles.bar}>
        <View style={styles.brand}>
          <ClassicSaldoMark size={22} />
          <Text style={[styles.brandText, { color: p.ink }]}>SALDO</Text>
        </View>

        <View style={styles.stepper}>
          <Pressable
            android_ripple={ripple}
            onPress={() => {
              triggerSelectionHaptic();
              onChangeMonth(addMonthsToKey(month, -1));
            }}
            style={({ pressed }) => [
              styles.stepBtn,
              { backgroundColor: p.bg, borderColor: p.border, opacity: pressed ? 0.72 : 1 },
            ]}
          >
            <ChevronLeft size={14} color={p.ink} />
          </Pressable>
          <Text numberOfLines={1} style={[styles.monthText, { color: p.ink }]}>
            {formatShortMonthLabel(month)}
          </Text>
          <Pressable
            android_ripple={ripple}
            onPress={() => {
              triggerSelectionHaptic();
              onChangeMonth(addMonthsToKey(month, 1));
            }}
            style={({ pressed }) => [
              styles.stepBtn,
              { backgroundColor: p.bg, borderColor: p.border, opacity: pressed ? 0.72 : 1 },
            ]}
          >
            <ChevronRight size={14} color={p.ink} />
          </Pressable>
        </View>

        <View style={styles.actions}>
          <Pressable
            accessibilityLabel={p.dark ? 'Mudar para Claro' : 'Mudar para Escuro'}
            android_ripple={ripple}
            onPress={() => {
              triggerSelectionHaptic();
              onToggleTheme();
            }}
            style={({ pressed }) => [
              styles.iconBtn,
              { backgroundColor: p.bg, borderColor: p.border, opacity: pressed ? 0.72 : 1 },
            ]}
          >
            {p.dark ? <Sun size={15} color={p.ink} /> : <Moon size={15} color={p.ink} />}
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
                backgroundColor: settingsActive ? p.accentBg : p.bg,
                borderColor: settingsActive ? p.accentBg : p.border,
                opacity: pressed ? 0.72 : 1,
              },
            ]}
          >
            <Settings size={15} color={settingsActive ? p.accentInk : p.ink} />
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
    height: 48,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  brandText: {
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  stepBtn: {
    width: 28,
    height: 28,
    borderRadius: 3,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  monthText: {
    fontSize: 12,
    fontWeight: '700',
    minWidth: 66,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 32,
    height: 30,
    borderRadius: 3,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
