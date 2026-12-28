import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { memo, useEffect } from 'react';
import type { PlatformKind } from '../../hooks/usePlatform';

export interface ToastMessage {
  message: string;
  severity: 'success' | 'error';
}

interface LedgerToastProps {
  toast: ToastMessage | null;
  platform: PlatformKind;
  onClose: () => void;
  durationMs?: number;
}

/**
 * Floating Classic Ledger top pill toast (Option 1):
 * - Positioned cleanly beneath the header so it never collides with the elevated center `+`
 *   button, recording pill, or virtual keyboard.
 * - Supports tap-to-dismiss and automatic dismissal with calm top-down entrance animation.
 */
export const LedgerToast = memo(function LedgerToast({
  toast,
  platform,
  onClose,
  durationMs,
}: LedgerToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timeout = durationMs ?? (toast.severity === 'error' ? 4200 : 2400);
    const id = window.setTimeout(onClose, timeout);
    return () => window.clearTimeout(id);
  }, [toast, durationMs, onClose]);

  if (!toast) return null;

  const isError = toast.severity === 'error';
  const positionClass =
    platform === 'mobile'
      ? 'top-[calc(env(safe-area-inset-top,0px)+60px)]'
      : 'top-[52px]';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      className={`pointer-events-none fixed right-3 left-3 z-[1500] flex justify-center ${positionClass}`}
    >
      <button
        type="button"
        onClick={onClose}
        className={`anim-toast pointer-events-auto inline-flex max-w-[340px] cursor-pointer items-center gap-2 rounded-full border bg-saldo-bg px-3.5 py-2 text-left text-xs font-semibold text-saldo-ink shadow-lg transition-transform duration-75 active:scale-95 ${
          isError ? 'border-saldo-red' : 'border-saldo-border'
        }`}
      >
        {isError ? (
          <AlertCircle size={15} className="shrink-0 text-saldo-red" />
        ) : (
          <CheckCircle2 size={15} className="shrink-0 text-saldo-green" />
        )}
        <span className="leading-snug">{toast.message}</span>
      </button>
    </div>
  );
});
