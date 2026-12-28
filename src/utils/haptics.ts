/**
 * Native Android WebView UI bridge (`__SALDO_ANDROID_UI__`) with safe fallbacks
 * for iOS, Desktop, and browser preview environments.
 */

export type HapticKind = 'light' | 'selection' | 'medium' | 'confirm';

interface SaldoAndroidUiBridge {
  haptic?: (kind: HapticKind) => void;
  setSystemBarStyle?: (isDark: boolean, bgHex: string) => void;
}

declare global {
  interface Window {
    __SALDO_ANDROID_UI__?: SaldoAndroidUiBridge;
    __saldoOnImeChange?: (visible: boolean, heightPx: number) => void;
    __saldoHandleNativeBack?: () => 'handled' | 'unhandled';
  }
}

/** Triggers crisp native tactile feedback on Android without requiring extra permissions. */
export function triggerHaptic(kind: HapticKind = 'light'): void {
  if (typeof window === 'undefined') return;
  try {
    const bridge = window.__SALDO_ANDROID_UI__;
    if (bridge?.haptic) {
      bridge.haptic(kind);
      return;
    }
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      const duration = kind === 'medium' ? 18 : kind === 'confirm' ? 14 : 8;
      navigator.vibrate(duration);
    }
  } catch {
    // Ignore unsupported vibration/haptic environments.
  }
}

/** Syncs Android status bar & navigation bar icon contrast and root background with Saldo theme. */
export function syncAndroidSystemBars(isDark: boolean, chromeHex: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.__SALDO_ANDROID_UI__?.setSystemBarStyle?.(isDark, chromeHex);
  } catch {
    // Ignore when running outside Android WebView.
  }
}
