import { Platform } from 'react-native';

/** Triggers light native haptic feedback on Android/iOS (safe no-op on web). */
export function triggerSelectionHaptic(): void {
  if (Platform.OS === 'web') return;
  try {
    const Haptics = require('expo-haptics') as { selectionAsync: () => Promise<void> };
    void Haptics.selectionAsync();
  } catch {
    // Ignore when haptics unavailable.
  }
}

/** Triggers medium impact native haptic feedback for primary actions (save, pay, FAB). */
export function triggerImpactHaptic(): void {
  if (Platform.OS === 'web') return;
  try {
    const Haptics = require('expo-haptics') as {
      impactAsync: (style: string) => Promise<void>;
      ImpactFeedbackStyle: { Light: string; Medium: string };
    };
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // Ignore when haptics unavailable.
  }
}
