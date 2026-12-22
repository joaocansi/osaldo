import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ClassicPalette } from '@saldo/design-tokens';
import { triggerImpactHaptic, triggerSelectionHaptic } from '../../../adapters/mobile-haptics';

/** Sharp utilitarian button for Ledger Classic Mobile with native Android ripple & haptics. */
export function ClassicButton({
  p,
  label,
  icon,
  onPress,
  primary = false,
  danger = false,
  disabled = false,
  compact = false,
}: {
  p: ClassicPalette;
  label: string;
  icon?: ReactNode;
  onPress?: () => void;
  primary?: boolean;
  danger?: boolean;
  disabled?: boolean;
  compact?: boolean;
}) {
  const bg = danger ? p.red : primary ? p.accentBg : p.bg;
  const fg = danger ? '#FFFFFF' : primary ? p.accentInk : p.ink;
  const borderColor = danger ? p.red : primary ? p.accentBg : p.border;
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
          height: compact ? 32 : 40,
          paddingHorizontal: compact ? 10 : 14,
          backgroundColor: bg,
          borderColor,
          opacity: disabled ? 0.45 : pressed ? 0.78 : 1,
        },
      ]}
    >
      {icon ? <View style={styles.iconWrap}>{icon}</View> : null}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    overflow: 'hidden',
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontWeight: '700',
  },
});
