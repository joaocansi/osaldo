import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import type { ClassicPalette } from '@saldo/design-tokens';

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
  disabled = false,
  placeholder = 'Selecione...',
}: {
  p: ClassicPalette;
  label?: string;
  value: string;
  options: LedgerSelectOption[];
  onChange: (v: string) => void;
  disabled?: boolean;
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
        disabled={disabled}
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
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.55 : 1,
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
