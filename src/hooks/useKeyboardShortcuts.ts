import { useEffect } from 'react';

interface ShortcutHandlers {
  onSelectTabIndex: (index: number) => void;
  onNewTransaction: () => void;
  onNewTransfer: () => void;
  onOpenConsultas: () => void;
}

/**
 * Registers Desktop Classic accounting keyboard shortcuts:
 * - `Alt+1..8`: Switch main tabs
 * - `F2`: New transaction
 * - `F3`: New transfer
 * - `Ctrl+K` / `Cmd+K`: Open Consultas command desk
 */
export function useKeyboardShortcuts(handlers: ShortcutHandlers) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        handlers.onOpenConsultas();
        return;
      }
      if (e.key === 'F2') {
        e.preventDefault();
        handlers.onNewTransaction();
        return;
      }
      if (e.key === 'F3') {
        e.preventDefault();
        handlers.onNewTransfer();
        return;
      }
      if (e.altKey && !isTyping && e.key >= '1' && e.key <= '8') {
        e.preventDefault();
        handlers.onSelectTabIndex(Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlers]);
}
