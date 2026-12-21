import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Plus } from 'lucide-react';
import type { ModernPalette } from '@saldo/design-tokens';

/** Flutter-faithful split CTA `+ Registrar | ▾` with anchored quick-action menu. */
export function RegisterSplitButton({
  p,
  onNewExpense,
  onNewIncome,
  onTransfer,
  onOpenAI,
}: {
  p: ModernPalette;
  onNewExpense: () => void;
  onNewIncome: () => void;
  onTransfer: () => void;
  onOpenAI: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-flex' }}>
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          height: 40,
          borderRadius: 12,
          background: p.primary,
          color: p.onPrimary,
          overflow: 'hidden',
        }}
      >
        <button
          type="button"
          onClick={onNewExpense}
          style={{
            height: '100%',
            padding: '0 14px',
            background: 'transparent',
            color: p.onPrimary,
            border: 'none',
            fontSize: 13.5,
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            cursor: 'pointer',
          }}
        >
          <Plus size={16} />
          <span>Registrar</span>
        </button>
        <div style={{ width: 1, height: 20, background: `${p.onPrimary}28` }} />
        <button
          type="button"
          aria-label="Mais opções de registro"
          onClick={() => setOpen((o) => !o)}
          style={{
            height: '100%',
            width: 34,
            background: 'transparent',
            color: p.onPrimary,
            border: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <ChevronDown size={15} />
        </button>
      </div>
      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            right: 0,
            minWidth: 205,
            background: p.surface,
            border: `1px solid ${p.border}`,
            borderRadius: 12,
            padding: 6,
            boxShadow: '0 12px 32px rgba(0,0,0,0.28)',
            zIndex: 60,
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
          }}
        >
          {[
            ['Nova despesa', onNewExpense],
            ['Nova receita', onNewIncome],
            ['Transferência entre contas', onTransfer],
            ['Lançar com Assistente / Voz', onOpenAI],
          ].map(([label, fn]) => (
            <button
              key={label as string}
              type="button"
              onClick={() => {
                setOpen(false);
                (fn as () => void)();
              }}
              style={{
                height: 36,
                padding: '0 10px',
                borderRadius: 8,
                background: 'transparent',
                color: p.ink,
                border: 'none',
                textAlign: 'left',
                fontSize: 13,
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              {label as string}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
