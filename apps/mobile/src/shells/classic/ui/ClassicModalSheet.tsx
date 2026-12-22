import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import type { ClassicPalette } from '@saldo/design-tokens';

/**
 * Native-ergonomic utilitarian dialog modal for Ledger Classic Mobile:
 * - KeyboardAvoidingView + `keyboardShouldPersistTaps="handled"`
 * - SafeArea insets + tap-backdrop-to-dismiss + instant presentation
 */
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
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType="none" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View
          style={[
            styles.backdrop,
            {
              paddingTop: Math.max(16, insets.top + 8),
              paddingBottom: Math.max(16, insets.bottom + 8),
            },
          ]}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
          <View style={[styles.dialog, { backgroundColor: p.bg, borderColor: p.border }]}>
            <View style={[styles.header, { backgroundColor: p.head, borderBottomColor: p.border }]}>
              <Text style={[styles.title, { color: p.ink }]}>{title}</Text>
              <Pressable
                accessibilityLabel="Fechar"
                android_ripple={{ color: p.dark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.1)' }}
                onPress={onClose}
                style={styles.closeBtn}
              >
                <X size={15} color={p.muted} />
              </Pressable>
            </View>
            <ScrollView
              contentContainerStyle={styles.body}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {children}
            </ScrollView>
            {footer ? (
              <View style={[styles.footer, { backgroundColor: p.toolbar, borderTopColor: p.border }]}>
                {footer}
              </View>
            ) : null}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.56)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  dialog: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '90%',
    borderRadius: 4,
    borderWidth: 1,
    overflow: 'hidden',
    elevation: 8,
  },
  header: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { fontSize: 12.5, fontWeight: '800', textTransform: 'uppercase' },
  closeBtn: { padding: 6, borderRadius: 3 },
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
