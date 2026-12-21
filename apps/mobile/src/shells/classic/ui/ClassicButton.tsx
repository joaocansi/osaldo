import { Pressable, StyleSheet, Text } from 'react-native';
import type { ClassicPalette } from '@saldo/design-tokens';

/** Sharp utilitarian button for Ledger Classic Mobile. */
export function ClassicButton({
  p,
  label,
  onPress,
  primary = false,
  danger = false,
  disabled = false,
  compact = false,
}: {
  p: ClassicPalette;
  label: string;
  onPress?: () => void;
  primary?: boolean;
  danger?: boolean;
  disabled?: boolean;
  compact?: boolean;
}) {
  const bg = danger ? p.red : primary ? p.accentBg : p.bg;
  const fg = danger ? '#FFFFFF' : primary ? p.accentInk : p.ink;
  const borderColor = danger ? p.red : primary ? p.accentBg : p.border;

  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.btn,
        {
          height: compact ? 30 : 38,
          paddingHorizontal: compact ? 10 : 14,
          backgroundColor: bg,
          borderColor,
          opacity: disabled ? 0.45 : 1,
        },
      ]}
    >
      <Text
        numberOfLines={1}
        style={[
          styles.label,
          { color: fg, fontSize: compact ? 11.5 : 13 },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    borderRadius: 3,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontWeight: '700',
  },
});
