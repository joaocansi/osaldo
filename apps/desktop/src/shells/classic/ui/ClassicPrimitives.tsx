import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { addMonthsToKey, formatMonthLabel } from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';

/** Exact 30px sharp-bordered Ledger Classic button. */
export function LedgerButton({
  p,
  label,
  onClick,
  primary = false,
  danger = false,
  disabled = false,
  height = 30,
}: {
  p: ClassicPalette;
  label: string;
  onClick?: () => void;
  primary?: boolean;
  danger?: boolean;
  disabled?: boolean;
  height?: number;
}) {
  const bg = danger ? p.red : primary ? p.accentBg : p.bg;
  const fg = danger ? '#FFFFFF' : primary ? p.accentInk : p.ink;
  const bd = danger ? p.red : primary ? p.accentBg : p.border;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      style={{
        height,
        padding: '0 11px',
        background: bg,
        color: fg,
        border: `1px solid ${bd}`,
        borderRadius: 3,
        fontSize: 12.5,
        fontWeight: 600,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.45 : 1,
        whiteSpace: 'nowrap',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {label}
    </button>
  );
}

/** Sharp 34px Ledger Classic text field with static 11px top label. */
export function LedgerTextField({
  p,
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  mono = false,
  onEnter,
}: {
  p: ClassicPalette;
  label?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: 'text' | 'password' | 'date';
  mono?: boolean;
  onEnter?: () => void;
}) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 4, width: '100%' }}>
      {label && (
        <span style={{ fontSize: 11, fontWeight: 600, color: p.muted }}>{label}</span>
      )}
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && onEnter) onEnter();
        }}
        style={{
          height: 34,
          padding: '0 10px',
          background: p.bg,
          color: p.ink,
          border: `1px solid ${p.border}`,
          borderRadius: 3,
          fontSize: 12.5,
          fontVariantNumeric: mono ? 'tabular-nums' : undefined,
          outline: 'none',
          width: '100%',
          boxSizing: 'border-box',
        }}
      />
    </label>
  );
}

export interface LedgerSelectOption {
  value: string;
  label: string;
  group?: string;
  badge?: string;
  badgeHighlight?: boolean;
}

/**
 * Anchored 34px Ledger Classic select dropdown that opens strictly below the
 * trigger and displays optional group headers and account/card badges.
 */
export function LedgerSelectField({
  p,
  label,
  value,
  options,
  onChange,
  placeholder = 'Selecione...',
}: {
  p: ClassicPalette;
  label?: string;
  value: string;
  options: LedgerSelectOption[];
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  const badgeStyle = (hl?: boolean) => ({
    fontSize: 10,
    fontWeight: 700,
    padding: '1px 5px',
    borderRadius: 2,
    color: hl ? p.blue : p.muted,
    background: hl ? `${p.blue}18` : p.head,
    border: `1px solid ${hl ? `${p.blue}55` : p.grid}`,
  });

  let lastGroup: string | undefined;
  return (
    <div ref={ref} style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 4, width: '100%' }}>
      {label && <span style={{ fontSize: 11, fontWeight: 600, color: p.muted }}>{label}</span>}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        style={{
          height: 34,
          padding: '0 10px',
          background: p.bg,
          color: selected ? p.ink : p.muted,
          border: `1px solid ${open ? p.blue : p.border}`,
          borderRadius: 3,
          fontSize: 12.5,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          cursor: 'pointer',
          width: '100%',
        }}
      >
        <span style={{ flex: 1, textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {selected?.label ?? placeholder}
        </span>
        {selected?.badge && <span style={badgeStyle(selected.badgeHighlight)}>{selected.badge}</span>}
        <ChevronDown size={14} color={p.muted} />
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 2px)',
            left: 0,
            right: 0,
            maxHeight: 240,
            overflowY: 'auto',
            background: p.bg,
            border: `1px solid ${p.border}`,
            borderRadius: 3,
            boxShadow: '0 6px 18px rgba(0,0,0,0.16)',
            zIndex: 50,
            padding: '2px 0',
          }}
        >
          {options.map((opt) => {
            const showGroup = opt.group && opt.group !== lastGroup;
            if (opt.group) lastGroup = opt.group;
            const isSel = opt.value === value;
            return (
              <div key={opt.value}>
                {showGroup && (
                  <div
                    style={{
                      padding: '5px 10px 3px',
                      fontSize: 10,
                      fontWeight: 700,
                      letterSpacing: '0.05em',
                      color: p.muted,
                      borderTop: `1px solid ${p.grid}`,
                    }}
                  >
                    {opt.group?.toUpperCase()}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  style={{
                    width: '100%',
                    height: 31,
                    padding: '0 10px',
                    background: isSel ? `${p.blue}14` : 'transparent',
                    color: isSel ? p.blue : p.ink,
                    border: 'none',
                    fontSize: 12.5,
                    fontWeight: isSel ? 700 : 500,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ flex: 1, textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {opt.label}
                  </span>
                  {opt.badge && <span style={badgeStyle(opt.badgeHighlight)}>{opt.badge}</span>}
                  {isSel && <Check size={13} color={p.blue} />}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Exact 30px inline month stepper (`‹ Dezembro 2026 ›`). */
export function ClassicMonthStepper({
  p,
  month,
  onChange,
}: {
  p: ClassicPalette;
  month: string;
  onChange: (m: string) => void;
}) {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      <LedgerButton p={p} label="‹" onClick={() => onChange(addMonthsToKey(month, -1))} />
      <div
        style={{
          height: 30,
          padding: '0 12px',
          background: p.bg,
          border: `1px solid ${p.border}`,
          borderRadius: 3,
          display: 'inline-flex',
          alignItems: 'center',
          fontSize: 12.5,
          fontWeight: 700,
          color: p.ink,
          whiteSpace: 'nowrap',
        }}
      >
        {formatMonthLabel(month)}
      </div>
      <LedgerButton p={p} label="›" onClick={() => onChange(addMonthsToKey(month, 1))} />
    </div>
  );
}

/** Sharp 3px Classic modal frame with shaded header and action footer. */
export function ClassicModal({
  p,
  title,
  onClose,
  footer,
  maxWidth = 480,
  children,
}: {
  p: ClassicPalette;
  title: string;
  onClose: () => void;
  footer: ReactNode;
  maxWidth?: number;
  children: ReactNode;
}) {
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth,
          background: p.bg,
          border: `1px solid ${p.border}`,
          borderRadius: 3,
          boxShadow: '0 14px 36px rgba(0,0,0,0.28)',
        }}
      >
        <div
          style={{
            height: 36,
            padding: '0 14px',
            background: p.head,
            borderBottom: `1px solid ${p.border}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: '0.04em', color: p.ink }}>
            {title.toUpperCase()}
          </span>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: p.muted, cursor: 'pointer', fontSize: 15 }}
          >
            ✕
          </button>
        </div>
        <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>{children}</div>
        <div
          style={{
            padding: '8px 14px',
            background: p.toolbar,
            borderTop: `1px solid ${p.border}`,
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 6,
          }}
        >
          {footer}
        </div>
      </div>
    </div>
  );
}
