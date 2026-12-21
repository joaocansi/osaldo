import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import type { ModernPalette } from '@saldo/design-tokens';

/** Matte editorial card surface for Modern Mobile. */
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
      <Pressable onPress={onPress} style={cardStyle}>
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
  },
});
