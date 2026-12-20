import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { addMonthsToKey, formatMonthLabel } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';

/** Matte editorial card surface matching Flutter's `SaldoMatteCard`. */
export function ModernCard({
  p,
  children,
  style,
  onClick,
}: {
  p: ModernPalette;
  children: ReactNode;
  style?: CSSProperties;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      style={{
        background: p.surface,
        border: `1px solid ${p.border}`,
        borderRadius: 16,
        padding: 20,
        cursor: onClick ? 'pointer' : undefined,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** Rounded pill/action button with optional leading icon. */
export function ModernButton({
  p,
  label,
  icon,
  onClick,
  primary = false,
  danger = false,
  disabled = false,
  compact = false,
}: {
  p: ModernPalette;
  label: string;
  icon?: ReactNode;
  onClick?: () => void;
  primary?: boolean;
  danger?: boolean;
  disabled?: boolean;
  compact?: boolean;
}) {
  const bg = danger ? p.red : primary ? p.primary : p.surface;
  const fg = danger ? '#FFFFFF' : primary ? p.onPrimary : p.ink;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      style={{
        height: compact ? 32 : 38,
        padding: compact ? '0 12px' : '0 16px',
        borderRadius: 12,
        background: bg,
        color: fg,
        border: `1px solid ${primary || danger ? bg : p.border}`,
        fontSize: compact ? 12.5 : 13.5,
        fontWeight: 600,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.45 : 1,
        whiteSpace: 'nowrap',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 7,
      }}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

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

/** Pill month stepper (`‹ Dezembro 2026 ›`). */
export function ModernMonthStepper({
  p,
  month,
  onChange,
}: {
  p: ModernPalette;
  month: string;
  onChange: (m: string) => void;
}) {
  return (
    <div
      style={{
        height: 40,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '0 8px',
        borderRadius: 12,
        background: p.surface,
        border: `1px solid ${p.border}`,
        color: p.ink,
        fontSize: 13.5,
        fontWeight: 600,
      }}
    >
      <button
        type="button"
        onClick={() => onChange(addMonthsToKey(month, -1))}
        style={{ width: 28, height: 28, borderRadius: 8, background: 'transparent', border: 'none', color: p.muted, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
      >
        <ChevronLeft size={16} />
      </button>
      <span style={{ padding: '0 4px', whiteSpace: 'nowrap' }}>{formatMonthLabel(month)}</span>
      <button
        type="button"
        onClick={() => onChange(addMonthsToKey(month, 1))}
        style={{ width: 28, height: 28, borderRadius: 8, background: 'transparent', border: 'none', color: p.muted, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}

/** Smooth thin progress bar (single or two-tone for credit cards). */
export function ModernProgressBar({
  p,
  ratio,
  secondaryRatio = 0,
  color,
  secondaryColor,
}: {
  p: ModernPalette;
  ratio: number;
  secondaryRatio?: number;
  color: string;
  secondaryColor?: string;
}) {
  const w1 = Math.min(100, Math.max(0, ratio * 100));
  const w2 = Math.min(100 - w1, Math.max(0, secondaryRatio * 100));
  return (
    <div style={{ height: 6, borderRadius: 999, background: p.surfaceAlt, overflow: 'hidden', display: 'flex' }}>
      <div style={{ width: `${w1}%`, height: '100%', background: color, transition: 'width 200ms ease' }} />
      {w2 > 0 && <div style={{ width: `${w2}%`, height: '100%', background: secondaryColor ?? `${color}66` }} />}
    </div>
  );
}

/** Small square calendar day badge matching `SaldoDayBadge`. */
export function DayBadge({ p, day }: { p: ModernPalette; day: number }) {
  return (
    <div
      style={{
        width: 34,
        height: 34,
        borderRadius: 10,
        background: p.surfaceAlt,
        border: `1px solid ${p.border}`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <span style={{ fontSize: 12.5, fontWeight: 700, color: p.ink, fontVariantNumeric: 'tabular-nums' }}>
        {String(day).padStart(2, '0')}
      </span>
    </div>
  );
}
