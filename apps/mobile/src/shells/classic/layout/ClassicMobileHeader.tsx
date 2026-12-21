import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight, Moon, Settings, Sun } from 'lucide-react-native';
import { addMonthsToKey, formatShortMonthLabel } from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { ClassicSaldoMark } from '../ui/ClassicSaldoMark';

/**
 * Persistent top accounting bar for Ledger Classic Mobile:
 * Saldo SVG emblem + brand, compact month stepper, 1-tap Theme toggle, and 1-tap Settings gear.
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
  return (
    <View style={[styles.bar, { backgroundColor: p.chrome, borderBottomColor: p.border }]}>
      <View style={styles.brand}>
        <ClassicSaldoMark size={22} />
        <Text style={[styles.brandText, { color: p.ink }]}>SALDO</Text>
      </View>

      <View style={styles.stepper}>
        <Pressable
          onPress={() => onChangeMonth(addMonthsToKey(month, -1))}
          style={[styles.stepBtn, { backgroundColor: p.bg, borderColor: p.border }]}
        >
          <ChevronLeft size={14} color={p.ink} />
        </Pressable>
        <Text numberOfLines={1} style={[styles.monthText, { color: p.ink }]}>
          {formatShortMonthLabel(month)}
        </Text>
        <Pressable
          onPress={() => onChangeMonth(addMonthsToKey(month, 1))}
          style={[styles.stepBtn, { backgroundColor: p.bg, borderColor: p.border }]}
        >
          <ChevronRight size={14} color={p.ink} />
        </Pressable>
      </View>

      <View style={styles.actions}>
        <Pressable
          accessibilityLabel={p.dark ? 'Mudar para Claro' : 'Mudar para Escuro'}
          onPress={onToggleTheme}
          style={[styles.iconBtn, { backgroundColor: p.bg, borderColor: p.border }]}
        >
          {p.dark ? <Sun size={15} color={p.ink} /> : <Moon size={15} color={p.ink} />}
        </Pressable>
        <Pressable
          accessibilityLabel="Configurações"
          onPress={onOpenSettings}
          style={[
            styles.iconBtn,
            {
              backgroundColor: settingsActive ? p.accentBg : p.bg,
              borderColor: settingsActive ? p.accentBg : p.border,
            },
          ]}
        >
          <Settings size={15} color={settingsActive ? p.accentInk : p.ink} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: 46,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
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
    width: 26,
    height: 26,
    borderRadius: 3,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
    gap: 5,
  },
  iconBtn: {
    width: 30,
    height: 28,
    borderRadius: 3,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
