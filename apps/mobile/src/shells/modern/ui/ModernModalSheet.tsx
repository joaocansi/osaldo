import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ModernPalette } from '@saldo/design-tokens';

/** Rounded matte bottom/center modal sheet frame for Modern Mobile. */
export function ModernModalSheet({
  p,
  title,
  visible,
  onClose,
  children,
}: {
  p: ModernPalette;
  title: string;
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { backgroundColor: p.surface, borderColor: p.border }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: p.ink }]}>{title}</Text>
            <Pressable onPress={onClose} style={[styles.close, { backgroundColor: p.surfaceAlt }]}>
              <Text style={{ color: p.muted, fontWeight: '700' }}>✕</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.body}>{children}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.58)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '90%',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 17, fontWeight: '800' },
  close: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  body: { gap: 12, paddingBottom: 16 },
});
