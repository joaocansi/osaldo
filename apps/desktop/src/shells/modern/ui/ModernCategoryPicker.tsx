import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { FINANCE_CATEGORIES } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import { CategoryIcon } from './CategoryIcons';

/** Clean dropdown-style Category Selector opening a 2-column neutral icon grid for Modern Desktop. */
export function ModernCategoryPicker({
  p,
  label = 'Categoria',
  value,
  onChange,
}: {
  p: ModernPalette;
  label?: string;
  value: string;
  onChange: (category: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  return (
    <div ref={wrapRef} style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 5 }}>
      <span style={{ fontSize: 12, fontWeight: 600, color: p.muted }}>{label}</span>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        style={{
          height: 38,
          padding: '0 10px',
          borderRadius: 10,
          border: `1px solid ${open ? p.primary : p.border}`,
          background: p.surfaceAlt,
          color: p.ink,
          fontSize: 13,
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          cursor: 'pointer',
        }}
      >
        <span style={{ width: 24, height: 24, borderRadius: 7, background: p.surface, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
          <CategoryIcon category={value} size={14} color={p.ink} />
        </span>
        <span style={{ flex: 1, textAlign: 'left' }}>{value}</span>
        <ChevronDown size={14} color={p.muted} />
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            minWidth: 320,
            marginTop: 6,
            zIndex: 60,
            background: p.surface,
            border: `1px solid ${p.border}`,
            borderRadius: 14,
            padding: 8,
            boxShadow: '0 14px 36px rgba(0,0,0,0.22)',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 6,
          }}
        >
          {FINANCE_CATEGORIES.map((cat) => {
            const active = value === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  onChange(cat);
                  setOpen(false);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '7px 9px',
                  borderRadius: 10,
                  border: `1px solid ${active ? p.primary : p.border}`,
                  background: active ? p.primary : p.surfaceAlt,
                  color: active ? p.onPrimary : p.ink,
                  fontSize: 12.5,
                  fontWeight: active ? 700 : 600,
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <span
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 7,
                    background: active ? 'rgba(255,255,255,0.14)' : p.surface,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <CategoryIcon category={cat} size={13} color={active ? p.onPrimary : p.muted} />
                </span>
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{cat}</span>
                {active && <Check size={13} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
