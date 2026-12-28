import { useEffect, useRef } from 'react';

interface BackEntry {
  id: number;
  handler: () => boolean | void;
}

let nextEntryId = 1;
const backStack: BackEntry[] = [];

function dispatchNativeBack(): 'handled' | 'unhandled' {
  for (let i = backStack.length - 1; i >= 0; i -= 1) {
    const entry = backStack[i];
    const result = entry.handler();
    if (result !== false) {
      return 'handled';
    }
  }
  return 'unhandled';
}

if (typeof window !== 'undefined') {
  window.__saldoHandleNativeBack = dispatchNativeBack;
}

/**
 * Registers a LIFO back-button/gesture handler for Android WebView (`MainActivity.kt`).
 * Later-mounted layers (nested pickers -> modals -> transaction sheet -> detail panels -> tabs)
 * automatically take priority over earlier layers.
 */
export function useMobileBackHandler(enabled: boolean, onBack: () => boolean | void): void {
  const handlerRef = useRef(onBack);
  handlerRef.current = onBack;

  useEffect(() => {
    if (!enabled) return;
    if (typeof window !== 'undefined' && !window.__saldoHandleNativeBack) {
      window.__saldoHandleNativeBack = dispatchNativeBack;
    }

    const entry: BackEntry = {
      id: nextEntryId++,
      handler: () => handlerRef.current(),
    };
    backStack.push(entry);

    return () => {
      const idx = backStack.findIndex((item) => item.id === entry.id);
      if (idx >= 0) backStack.splice(idx, 1);
    };
  }, [enabled]);
}
