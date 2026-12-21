import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight, Moon, Settings, Sparkles, Sun } from 'lucide-react-native';
import { addMonthsToKey, formatShortMonthLabel } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import { ModernSaldoMark } from '../ui/ModernSaldoMark';

/**
 * Persistent Modern Mobile top bar matching Desktop Modern & Flutter Modern Mobile:
 * Official SaldoMark SVG + Saldo wordmark, compact pill Month Stepper,
 * 1-tap Theme switch, Assistant sparkle, and 1-tap Settings gear.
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
  return (
    <View style={[styles.bar, { backgroundColor: p.surface, borderBottomColor: p.border }]}>
      <View style={styles.brand}>
        <ModernSaldoMark size={26} />
        <Text style={[styles.brandText, { color: p.ink }]}>Saldo</Text>
      </View>

      <View style={[styles.monthPill, { backgroundColor: p.surfaceAlt, borderColor: p.border }]}>
        <Pressable onPress={() => onChangeMonth(addMonthsToKey(month, -1))} style={styles.stepHit}>
          <ChevronLeft size={14} color={p.ink} />
        </Pressable>
        <Text numberOfLines={1} style={[styles.monthLabel, { color: p.ink }]}>
          {formatShortMonthLabel(month)}
        </Text>
        <Pressable onPress={() => onChangeMonth(addMonthsToKey(month, 1))} style={styles.stepHit}>
          <ChevronRight size={14} color={p.ink} />
        </Pressable>
      </View>

      <View style={styles.actions}>
        <Pressable
          accessibilityLabel={p.dark ? 'Modo claro' : 'Modo escuro'}
          onPress={onToggleTheme}
          style={[styles.iconBtn, { backgroundColor: p.surfaceAlt, borderColor: p.border }]}
        >
          {p.dark ? <Sun size={15} color={p.ink} /> : <Moon size={15} color={p.ink} />}
        </Pressable>
        <Pressable
          accessibilityLabel="Assistente"
          onPress={onOpenAssistant}
          style={[
            styles.iconBtn,
            {
              backgroundColor: assistantActive ? p.primary : p.surfaceAlt,
              borderColor: assistantActive ? p.primary : p.border,
            },
          ]}
        >
          <Sparkles size={15} color={assistantActive ? p.onPrimary : p.ink} />
        </Pressable>
        <Pressable
          accessibilityLabel="Configurações"
          onPress={onOpenSettings}
          style={[
            styles.iconBtn,
            {
              backgroundColor: settingsActive ? p.primary : p.surfaceAlt,
              borderColor: settingsActive ? p.primary : p.border,
            },
          ]}
        >
          <Settings size={15} color={settingsActive ? p.onPrimary : p.ink} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: 54,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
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
    height: 30,
    paddingHorizontal: 4,
    gap: 2,
  },
  stepHit: {
    width: 24,
    height: 24,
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
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
