import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ClassicPalette } from '@saldo/design-tokens';

/** Sharp utilitarian modal sheet frame for Ledger Classic Mobile. */
export function ClassicModalSheet({
  p,
  title,
  visible,
  onClose,
  footer,
  children,
}: {
  p: ClassicPalette;
  title: string;
  visible: boolean;
  onClose: () => void;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.dialog, { backgroundColor: p.bg, borderColor: p.border }]}>
          <View style={[styles.header, { backgroundColor: p.head, borderBottomColor: p.border }]}>
            <Text style={[styles.title, { color: p.ink }]}>{title}</Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Text style={{ color: p.muted, fontWeight: '700', fontSize: 14 }}>✕</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.body}>{children}</ScrollView>
          {footer ? (
            <View style={[styles.footer, { backgroundColor: p.toolbar, borderTopColor: p.border }]}>
              {footer}
            </View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'center',
    padding: 16,
  },
  dialog: {
    maxHeight: '88%',
    borderRadius: 4,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { fontSize: 12.5, fontWeight: '800', textTransform: 'uppercase' },
  closeBtn: { padding: 4 },
  body: { padding: 14, gap: 12 },
  footer: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
});
