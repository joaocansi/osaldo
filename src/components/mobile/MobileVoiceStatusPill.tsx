import { ChevronLeft, Loader2, Trash2 } from 'lucide-react';
import { memo, useEffect, useRef } from 'react';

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
 * Floating WhatsApp-style recording & AI processing card rendered above the bottom
 * navigation bar while holding the elevated center `+` button (Approach B1).
 * Expands vertically across multiple lines without ellipsis truncation and auto-scrolls
 * to keep the most recently spoken words visible.
 */
export const MobileVoiceStatusPill = memo(function MobileVoiceStatusPill({
  recording,
  processing,
  cancelledBySlide,
  elapsedSec,
  liveTranscript,
}: MobileVoiceStatusPillProps) {
  const transcriptBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = transcriptBoxRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [liveTranscript]);

  if (!recording && !processing) return null;

  return (
    <div className="pointer-events-none fixed right-3 bottom-[84px] left-3 z-30">
      <div
        className={`flex flex-col gap-1.5 rounded-lg border px-3 py-2.5 shadow-lg transition-colors ${
          processing
            ? 'border-saldo-border bg-saldo-bg text-saldo-ink'
            : cancelledBySlide
              ? 'border-saldo-red bg-saldo-red-bg text-saldo-red'
              : 'border-saldo-border bg-saldo-bg text-saldo-ink'
        }`}
      >
        {processing ? (
          <>
            <div className="flex items-center gap-2">
              <Loader2 size={15} className="anim-spin shrink-0 text-saldo-accent-fg" />
              <span className="text-xs font-bold text-saldo-ink">Processando áudio com IA...</span>
            </div>
            {liveTranscript && (
              <div
                ref={transcriptBoxRef}
                className="max-h-28 overflow-y-auto whitespace-pre-wrap break-words text-xs leading-snug text-saldo-muted"
              >
                &ldquo;{liveTranscript}&rdquo;
              </div>
            )}
          </>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {cancelledBySlide ? (
                  <Trash2 size={15} className="shrink-0 text-saldo-red" />
                ) : (
                  <span className="inline-flex h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-saldo-danger-bg" />
                )}
                <span className="tabular text-xs font-extrabold text-saldo-ink">
                  {formatTimer(elapsedSec)}
                </span>
              </div>

              <span
                className={`inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold ${
                  cancelledBySlide ? 'text-saldo-red' : 'text-saldo-muted'
                }`}
              >
                {cancelledBySlide ? (
                  'Solte para cancelar'
                ) : (
                  <>
                    <ChevronLeft size={13} /> Deslize p/ cancelar
                  </>
                )}
              </span>
            </div>

            <div
              ref={transcriptBoxRef}
              className={`max-h-36 overflow-y-auto whitespace-pre-wrap break-words text-[12.5px] leading-snug ${
                cancelledBySlide
                  ? 'text-saldo-red'
                  : liveTranscript
                    ? 'font-medium text-saldo-ink'
                    : 'text-saldo-muted'
              }`}
            >
              {cancelledBySlide
                ? 'Gravação será descartada ao soltar.'
                : liveTranscript || 'Ouvindo... pode pausar para pensar; solte para enviar à IA.'}
            </div>
          </>
        )}
      </div>
    </div>
  );
});
