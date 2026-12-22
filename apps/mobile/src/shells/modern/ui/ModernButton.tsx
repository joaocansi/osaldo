import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ModernPalette } from '@saldo/design-tokens';
import { triggerImpactHaptic, triggerSelectionHaptic } from '../../../adapters/mobile-haptics';

/** Rounded pill action button for Modern Mobile with native Android ripple & haptics. */
export function ModernButton({
  p,
  label,
  icon,
  onPress,
  primary = false,
  danger = false,
  disabled = false,
  compact = false,
}: {
  p: ModernPalette;
  label: string;
  icon?: ReactNode;
  onPress?: () => void;
  primary?: boolean;
  danger?: boolean;
  disabled?: boolean;
  compact?: boolean;
}) {
  const bg = danger ? p.red : primary ? p.primary : p.surface;
  const fg = danger ? '#FFFFFF' : primary ? p.onPrimary : p.ink;
  const borderColor = primary || danger ? bg : p.border;
  const rippleColor =
    primary || danger
      ? 'rgba(255,255,255,0.22)'
      : p.dark
        ? 'rgba(255,255,255,0.14)'
        : 'rgba(0,0,0,0.08)';

  return (
    <Pressable
      disabled={disabled}
      android_ripple={{ color: rippleColor }}
      onPress={() => {
        if (primary || danger) triggerImpactHaptic();
        else triggerSelectionHaptic();
        onPress?.();
      }}
      style={({ pressed }) => [
        styles.btn,
        {
          height: compact ? 36 : 42,
          paddingHorizontal: compact ? 13 : 16,
          backgroundColor: bg,
          borderColor,
          opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
        },
      ]}
    >
      {icon ? <View style={styles.iconWrap}>{icon}</View> : null}
      <Text numberOfLines={1} style={[styles.label, { color: fg, fontSize: compact ? 12 : 13.5 }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    overflow: 'hidden',
  },
  iconWrap: { alignItems: 'center', justifyContent: 'center' },
  label: { fontWeight: '700' },
});
