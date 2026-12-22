import { Alert, Platform } from 'react-native';

/**
 * Shows a native Material AlertDialog on Android / UIAlertController on iOS
 * before destructive actions (with `window.confirm` fallback on web).
 */
export function confirmDestructiveAction(params: {
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
}): void {
  const { title, message, confirmLabel = 'Confirmar', onConfirm } = params;
  if (Platform.OS === 'web') {
    const confirmFn = (globalThis as unknown as { confirm?: (msg: string) => boolean }).confirm;
    const ok = typeof confirmFn === 'function' ? confirmFn(`${title}\n\n${message}`) : true;
    if (ok) onConfirm();
    return;
  }
  Alert.alert(
    title,
    message,
    [
      { text: 'Cancelar', style: 'cancel' },
      { text: confirmLabel, style: 'destructive', onPress: onConfirm },
    ],
    { cancelable: true },
  );
}
