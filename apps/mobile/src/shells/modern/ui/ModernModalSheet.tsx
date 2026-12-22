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
import type { ModernPalette } from '@saldo/design-tokens';

/**
 * Native-ergonomic bottom sheet modal for Modern Mobile:
 * - KeyboardAvoidingView + `keyboardShouldPersistTaps="handled"`
 * - SafeArea bottom inset so actions never sit behind the Android gesture bar
 * - Visual drag handle + tap-backdrop-to-dismiss
 */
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
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: p.surface,
                borderColor: p.border,
                paddingBottom: Math.max(16, insets.bottom + 10),
              },
            ]}
          >
            <View style={styles.handleWrap}>
              <View style={[styles.handle, { backgroundColor: p.border }]} />
            </View>
            <View style={styles.header}>
              <Text style={[styles.title, { color: p.ink }]}>{title}</Text>
              <Pressable
                accessibilityLabel="Fechar"
                android_ripple={{ color: p.dark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.08)' }}
                onPress={onClose}
                style={({ pressed }) => [
                  styles.close,
                  { backgroundColor: p.surfaceAlt, opacity: pressed ? 0.72 : 1 },
                ]}
              >
                <X size={16} color={p.muted} />
              </Pressable>
            </View>
            <ScrollView
              contentContainerStyle={styles.body}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {children}
            </ScrollView>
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
    backgroundColor: 'rgba(0,0,0,0.62)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '90%',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: 18,
    paddingTop: 10,
    gap: 12,
  },
  handleWrap: { alignItems: 'center', paddingBottom: 2 },
  handle: { width: 38, height: 4, borderRadius: 2 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 17, fontWeight: '800' },
  close: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  body: { gap: 12, paddingBottom: 10 },
});
