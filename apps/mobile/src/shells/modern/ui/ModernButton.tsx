import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ModernPalette } from '@saldo/design-tokens';

/** Rounded pill action button for Modern Mobile with optional vector icon. */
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

  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.btn,
        {
          height: compact ? 34 : 40,
          paddingHorizontal: compact ? 12 : 16,
          backgroundColor: bg,
          borderColor,
          opacity: disabled ? 0.45 : 1,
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
  },
  iconWrap: { alignItems: 'center', justifyContent: 'center' },
  label: { fontWeight: '700' },
});
