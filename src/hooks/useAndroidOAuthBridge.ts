import { listen } from '@tauri-apps/api/event';
import { useEffect } from 'react';
import { isTauriRuntime, saldoApi } from '../api/bridge';

interface SaldoAndroidOAuthBridge {
  openCustomTab: (url: string) => void;
  consumePendingCallback: () => string;
}

declare global {
  interface Window {
    __SALDO_ANDROID_OAUTH__?: SaldoAndroidOAuthBridge;
    __saldoReceiveOAuthCallback?: (callbackUrl: string) => void;
  }
}

/**
 * Bridges native Android Chrome Custom Tabs & OAuth redirect intents (`MainActivity.kt`)
 * with the Rust `connect_google_drive` command.
 */
export function useAndroidOAuthBridge() {
  useEffect(() => {
    if (!isTauriRuntime()) return;

    const deliverCallback = (callbackUrl: string) => {
      if (!callbackUrl) return;
      void saldoApi.completeOAuthCallback(callbackUrl).catch(() => {
        // Ignore stale callbacks when no OAuth login is awaiting completion.
      });
    };

    window.__saldoReceiveOAuthCallback = deliverCallback;

    // Drain any redirect URI captured while the WebView was initializing.
    const pending = window.__SALDO_ANDROID_OAUTH__?.consumePendingCallback?.();
    if (pending) {
      deliverCallback(pending);
    }

    let disposed = false;
    let unlisten: (() => void) | null = null;

    void listen<string>('saldo:open-oauth-url', (event) => {
      const authUrl = event.payload;
      if (!authUrl) return;
      if (window.__SALDO_ANDROID_OAUTH__?.openCustomTab) {
        window.__SALDO_ANDROID_OAUTH__.openCustomTab(authUrl);
      } else {
        window.open(authUrl, '_blank', 'noopener,noreferrer');
      }
    }).then((fn) => {
      if (disposed) {
        fn();
      } else {
        unlisten = fn;
      }
    });

    return () => {
      disposed = true;
      if (unlisten) unlisten();
      if (window.__saldoReceiveOAuthCallback === deliverCallback) {
        delete window.__saldoReceiveOAuthCallback;
      }
    };
  }, []);
}
