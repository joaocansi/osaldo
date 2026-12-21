import { Pressable, StyleSheet, Text } from 'react-native';
import type { ModernPalette } from '@saldo/design-tokens';

/** Rounded pill action button for Modern Mobile. */
export function ModernButton({
  p,
  label,
  onPress,
  primary = false,
  danger = false,
  disabled = false,
  compact = false,
}: {
  p: ModernPalette;
  label: string;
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
          height: compact ? 32 : 40,
          paddingHorizontal: compact ? 12 : 16,
          backgroundColor: bg,
          borderColor,
          opacity: disabled ? 0.45 : 1,
        },
      ]}
    >
      <Text numberOfLines={1} style={[styles.label, { color: fg, fontSize: compact ? 12 : 13.5 }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontWeight: '700' },
});
