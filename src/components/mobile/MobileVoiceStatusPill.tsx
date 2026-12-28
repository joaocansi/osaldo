import { ChevronLeft, Loader2, Trash2 } from 'lucide-react';
import { memo } from 'react';

interface MobileVoiceStatusPillProps {
  recording: boolean;
  processing: boolean;
  cancelledBySlide: boolean;
  elapsedSec: number;
  liveTranscript: string;
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * Floating WhatsApp-style recording & AI processing pill rendered above the bottom
 * navigation bar while holding the elevated center `+` button (Approach B1).
 */
export const MobileVoiceStatusPill = memo(function MobileVoiceStatusPill({
  recording,
  processing,
  cancelledBySlide,
  elapsedSec,
  liveTranscript,
}: MobileVoiceStatusPillProps) {
  if (!recording && !processing) return null;

  return (
    <div className="pointer-events-none fixed right-3 bottom-[84px] left-3 z-30">
      <div
        className={`flex items-center justify-between gap-2.5 rounded-lg border px-3 py-2.5 shadow-lg transition-colors ${
          processing
            ? 'border-saldo-border bg-saldo-bg text-saldo-ink'
            : cancelledBySlide
              ? 'border-saldo-red bg-saldo-red-bg text-saldo-red'
              : 'border-saldo-border bg-saldo-bg text-saldo-ink'
        }`}
      >
        {processing ? (
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <Loader2 size={16} className="anim-spin shrink-0 text-saldo-accent-fg" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-saldo-ink">Processando áudio com IA...</div>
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
              {cancelledBySlide ? (
                <Trash2 size={15} className="shrink-0 text-saldo-red" />
              ) : (
                <span className="inline-flex h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-saldo-danger-bg" />
              )}
              <span className="tabular shrink-0 text-xs font-extrabold text-saldo-ink">
                {formatTimer(elapsedSec)}
              </span>
              <span className="truncate text-xs text-saldo-muted">
                {cancelledBySlide
                  ? 'Solte para cancelar'
                  : liveTranscript || 'Ouvindo... solte para enviar à IA'}
              </span>
            </div>

            {!cancelledBySlide && (
              <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-saldo-muted">
                <ChevronLeft size={13} /> Cancelar
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
});
