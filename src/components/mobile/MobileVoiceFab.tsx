import ButtonBase from '@mui/material/ButtonBase';
import { ChevronLeft, Loader2, Mic, Trash2 } from 'lucide-react';
import { memo, useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { triggerHaptic } from '../../utils/haptics';

interface MobileVoiceFabProps {
  /** Extra vertical offset when rendered above Razão's 4-month projection peek bar. */
  elevated?: boolean;
  hasNativeOrWebSpeech: boolean;
  recording: boolean;
  processing: boolean;
  cancelledBySlide: boolean;
  elapsedSec: number;
  liveTranscript: string;
  onStartVoiceHold: () => boolean;
  onUpdateVoiceDrag: (cancelled: boolean) => void;
  onReleaseVoiceHold: (cancelled: boolean) => void;
  onShortTapHint: () => void;
}

const HOLD_ACTIVATION_MS = 160;
const SLIDE_CANCEL_DELTA_PX = 72;

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * Option A — Floating bottom-right WhatsApp-style push-to-talk Microphone button.
 * Placed safely above the bottom navigation bar and away from Android 14/15+
 * bottom-center Circle to Search gesture area.
 */
export const MobileVoiceFab = memo(function MobileVoiceFab({
  elevated = false,
  hasNativeOrWebSpeech,
  recording,
  processing,
  cancelledBySlide,
  elapsedSec,
  liveTranscript,
  onStartVoiceHold,
  onUpdateVoiceDrag,
  onReleaseVoiceHold,
  onShortTapHint,
}: MobileVoiceFabProps) {
  const holdTimer = useRef<number | null>(null);
  const holdActiveRef = useRef(false);
  const cancelledRef = useRef(false);
  const suppressNextClickRef = useRef(false);
  const startPoint = useRef<{ x: number; y: number } | null>(null);
  const activePointerId = useRef<number | null>(null);

  const clearHoldTimer = () => {
    if (holdTimer.current !== null) {
      window.clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
  };

  useEffect(() => clearHoldTimer, []);

  const handlePointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (processing) return;
    clearHoldTimer();
    holdActiveRef.current = false;
    cancelledRef.current = false;
    suppressNextClickRef.current = false;
    startPoint.current = { x: e.clientX, y: e.clientY };
    activePointerId.current = e.pointerId;
    const buttonEl = e.currentTarget;

    holdTimer.current = window.setTimeout(() => {
      holdTimer.current = null;
      suppressNextClickRef.current = true;
      triggerHaptic('medium');
      const started = onStartVoiceHold();
      if (started) {
        holdActiveRef.current = true;
        try {
          buttonEl.setPointerCapture(e.pointerId);
        } catch {
          // Ignore pointer capture errors on synthetic events.
        }
      }
    }, HOLD_ACTIVATION_MS);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!startPoint.current) return;
    if (!holdActiveRef.current) {
      const dx = Math.abs(e.clientX - startPoint.current.x);
      const dy = Math.abs(e.clientY - startPoint.current.y);
      if (dx > 16 || dy > 16) {
        clearHoldTimer();
      }
      return;
    }
    const slideLeft = startPoint.current.x - e.clientX;
    const nextCancelled = slideLeft > SLIDE_CANCEL_DELTA_PX;
    if (nextCancelled !== cancelledRef.current) {
      cancelledRef.current = nextCancelled;
      triggerHaptic('selection');
      onUpdateVoiceDrag(nextCancelled);
    }
  };

  const finishPointer = (e: ReactPointerEvent<HTMLButtonElement>, forceCancel = false) => {
    clearHoldTimer();
    startPoint.current = null;
    if (activePointerId.current !== null) {
      try {
        if (e.currentTarget.hasPointerCapture(activePointerId.current)) {
          e.currentTarget.releasePointerCapture(activePointerId.current);
        }
      } catch {
        // Ignore capture release errors.
      }
      activePointerId.current = null;
    }
    if (holdActiveRef.current) {
      holdActiveRef.current = false;
      const shouldCancel = forceCancel || cancelledRef.current;
      cancelledRef.current = false;
      onReleaseVoiceHold(shouldCancel);
    }
  };

  const handleClick = () => {
    clearHoldTimer();
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    if (processing) return;
    triggerHaptic('light');
    if (!hasNativeOrWebSpeech) {
      onStartVoiceHold();
      return;
    }
    onShortTapHint();
  };

  const bottomPositionClass = elevated ? 'bottom-[114px]' : 'bottom-[68px]';

  return (
    <div
      className={`pointer-events-none fixed right-3 left-3 z-30 flex items-center justify-end gap-2.5 ${bottomPositionClass}`}
    >
      {/* Inline WhatsApp-style recording / processing pill next to the floating mic */}
      {(recording || processing) && (
        <div
          className={`pointer-events-auto flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg border px-3 py-2 shadow-lg transition-colors ${
            processing
              ? 'border-saldo-border bg-saldo-bg text-saldo-ink'
              : cancelledBySlide
                ? 'border-saldo-red bg-saldo-red-bg text-saldo-red'
                : 'border-saldo-border bg-saldo-bg text-saldo-ink'
          }`}
        >
          {processing ? (
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <Loader2 size={15} className="anim-spin shrink-0 text-saldo-accent-fg" />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-saldo-ink">Processando com IA...</div>
                {liveTranscript && (
                  <div className="truncate text-[11px] text-saldo-muted">
                    &ldquo;{liveTranscript}&rdquo;
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <span
                  className={`inline-flex h-2.5 w-2.5 shrink-0 rounded-full ${
                    cancelledBySlide ? 'bg-saldo-red' : 'animate-pulse bg-saldo-danger-bg'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="tabular text-xs font-extrabold text-saldo-ink">
                      {formatTimer(elapsedSec)}
                    </span>
                    {!cancelledBySlide && (
                      <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-saldo-muted">
                        <ChevronLeft size={12} /> Cancelar
                      </span>
                    )}
                  </div>
                  <div className="truncate text-[11px] text-saldo-muted">
                    {cancelledBySlide
                      ? 'Solte para cancelar'
                      : liveTranscript || 'Ouvindo... solte para enviar à IA'}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Floating Bottom-Right Mic Button */}
      <ButtonBase
        type="button"
        aria-label="Segure para lançar por áudio"
        title="Segure para falar e solte para a IA processar"
        disabled={processing}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => finishPointer(e, false)}
        onPointerCancel={(e) => finishPointer(e, true)}
        onContextMenu={(e) => e.preventDefault()}
        onClick={handleClick}
        className={`pointer-events-auto inline-flex h-12 w-12 shrink-0 select-none items-center justify-center rounded-xl border transition-transform duration-100 ${
          processing
            ? 'border-saldo-border bg-saldo-head text-saldo-accent-fg shadow-md'
            : recording
              ? cancelledBySlide
                ? 'scale-105 border-saldo-muted bg-saldo-muted text-saldo-accent-ink shadow-lg'
                : 'scale-110 border-saldo-danger-bg bg-saldo-danger-bg text-saldo-danger-ink shadow-xl'
              : 'border-saldo-accent-bg bg-saldo-accent-bg text-saldo-accent-ink shadow-lg active:scale-95'
        }`}
      >
        {processing ? (
          <Loader2 size={20} className="anim-spin" />
        ) : recording && cancelledBySlide ? (
          <Trash2 size={20} strokeWidth={2.2} />
        ) : (
          <Mic size={20} strokeWidth={2.2} />
        )}
      </ButtonBase>
    </div>
  );
});
