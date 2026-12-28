import { useEffect, useSyncExternalStore } from 'react';

interface ViewportSnapshot {
  keyboardOpen: boolean;
  keyboardHeight: number;
}

let currentSnapshot: ViewportSnapshot = {
  keyboardOpen: false,
  keyboardHeight: 0,
};

let nativeImeActive = false;
const listeners = new Set<() => void>();

function emitSnapshot(next: ViewportSnapshot) {
  if (
    currentSnapshot.keyboardOpen === next.keyboardOpen &&
    currentSnapshot.keyboardHeight === next.keyboardHeight
  ) {
    return;
  }
  currentSnapshot = next;
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.keyboardOpen = next.keyboardOpen ? 'true' : 'false';
    document.documentElement.style.setProperty('--saldo-kb-height', `${next.keyboardHeight}px`);
  }
  listeners.forEach((fn) => fn());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): ViewportSnapshot {
  return currentSnapshot;
}

/** Smoothly dismisses the virtual keyboard before opening nested pickers or sheets. */
export function blurActiveElement(): void {
  if (typeof document === 'undefined') return;
  const active = document.activeElement;
  if (
    active instanceof HTMLInputElement ||
    active instanceof HTMLTextAreaElement ||
    active instanceof HTMLSelectElement
  ) {
    active.blur();
  }
}

/** Checks whether an element is an editable text/numeric field. */
export function isEditableField(el: Element | null): el is HTMLInputElement | HTMLTextAreaElement {
  if (!el) return false;
  if (el instanceof HTMLTextAreaElement) return !el.disabled && !el.readOnly;
  if (el instanceof HTMLInputElement) {
    const nonTextTypes = new Set([
      'button',
      'checkbox',
      'radio',
      'submit',
      'reset',
      'file',
      'hidden',
      'range',
      'color',
    ]);
    return !el.disabled && !el.readOnly && !nonTextTypes.has(el.type);
  }
  return false;
}

/** Scrolls an active input comfortably into view inside its nearest scrollable parent. */
export function scrollFieldIntoView(el: HTMLElement | null): void {
  if (!el || typeof window === 'undefined') return;
  const run = () => {
    if (!document.contains(el)) return;
    try {
      el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    } catch {
      el.scrollIntoView(false);
    }
  };
  window.requestAnimationFrame(run);
  window.setTimeout(run, 260);
}

/** Subscribes any component to the live mobile virtual keyboard open state. */
export function useKeyboardOpen(): boolean {
  return useSyncExternalStore(subscribe, () => getSnapshot().keyboardOpen, () => false);
}

/**
 * Installs mobile WebView keyboard & focus viewport listeners:
 * - Listens to Android native IME callbacks (`window.__saldoOnImeChange`) when available;
 * - Falls back to `window.visualViewport` height deltas + editable focus detection (iOS / web);
 * - Automatically scrolls focused fields into view after keyboard animation settles.
 */
export function useMobileViewport(enabled: boolean): ViewportSnapshot {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') {
      nativeImeActive = false;
      emitSnapshot({ keyboardOpen: false, keyboardHeight: 0 });
      return;
    }

    let baselineHeight = Math.max(window.innerHeight, window.visualViewport?.height ?? 0);

    const evaluateVisualViewport = () => {
      if (nativeImeActive) return;
      const vv = window.visualViewport;
      const activeEditable = isEditableField(document.activeElement);
      if (vv) {
        if (!activeEditable && vv.height > baselineHeight) {
          baselineHeight = vv.height;
        }
        const delta = Math.max(0, Math.round(baselineHeight - vv.height));
        const open = delta > 120 || (activeEditable && delta > 60);
        emitSnapshot({
          keyboardOpen: open,
          keyboardHeight: open ? delta : 0,
        });
      } else {
        emitSnapshot({
          keyboardOpen: activeEditable,
          keyboardHeight: 0,
        });
      }
    };

    const handleNativeIme = (visible: boolean, heightPx: number) => {
      nativeImeActive = true;
      const safeHeight = visible ? Math.max(0, Math.round(heightPx)) : 0;
      emitSnapshot({
        keyboardOpen: visible,
        keyboardHeight: safeHeight,
      });
      if (visible && isEditableField(document.activeElement)) {
        scrollFieldIntoView(document.activeElement);
      }
    };

    window.__saldoOnImeChange = handleNativeIme;

    const handleFocusIn = (e: FocusEvent) => {
      const target = e.target as Element | null;
      if (!isEditableField(target)) return;
      scrollFieldIntoView(target);
      window.setTimeout(evaluateVisualViewport, 180);
    };

    const handleFocusOut = () => {
      window.setTimeout(() => {
        if (!isEditableField(document.activeElement)) {
          if (!nativeImeActive) {
            emitSnapshot({ keyboardOpen: false, keyboardHeight: 0 });
          }
        }
      }, 120);
    };

    const handleOrientation = () => {
      window.setTimeout(() => {
        baselineHeight = Math.max(window.innerHeight, window.visualViewport?.height ?? 0);
        evaluateVisualViewport();
      }, 300);
    };

    document.addEventListener('focusin', handleFocusIn, true);
    document.addEventListener('focusout', handleFocusOut, true);
    window.addEventListener('orientationchange', handleOrientation);
    window.visualViewport?.addEventListener('resize', evaluateVisualViewport);

    return () => {
      if (window.__saldoOnImeChange === handleNativeIme) {
        delete window.__saldoOnImeChange;
      }
      nativeImeActive = false;
      document.removeEventListener('focusin', handleFocusIn, true);
      document.removeEventListener('focusout', handleFocusOut, true);
      window.removeEventListener('orientationchange', handleOrientation);
      window.visualViewport?.removeEventListener('resize', evaluateVisualViewport);
      emitSnapshot({ keyboardOpen: false, keyboardHeight: 0 });
    };
  }, [enabled]);

  return snapshot;
}
