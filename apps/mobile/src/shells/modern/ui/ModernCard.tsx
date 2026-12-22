import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import type { ModernPalette } from '@saldo/design-tokens';
import { triggerSelectionHaptic } from '../../../adapters/mobile-haptics';

/** Matte editorial card surface for Modern Mobile with native Android ripple when pressable. */
export function ModernCard({
  p,
  children,
  style,
  onPress,
}: {
  p: ModernPalette;
  children: ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
}) {
  const cardStyle: ViewStyle[] = [
    styles.card,
    { backgroundColor: p.surface, borderColor: p.border },
    ...(style ? [style] : []),
  ];

  if (onPress) {
    return (
      <Pressable
        android_ripple={{ color: p.dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)' }}
        onPress={() => {
          triggerSelectionHaptic();
          onPress();
        }}
        style={({ pressed }) => [...cardStyle, { opacity: pressed ? 0.86 : 1 }]}
      >
        {children}
      </Pressable>
    );
  }
  return <View style={cardStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    overflow: 'hidden',
  },
});
