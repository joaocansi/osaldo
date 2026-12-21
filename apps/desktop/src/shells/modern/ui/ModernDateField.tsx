import { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { addMonthsToKey, formatMonthLabel, toIsoDate } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';

const WEEKDAYS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'] as const;

function formatBRDate(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function shiftDays(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return toIsoDate(d);
}

/** Theme-aware interactive Calendar Date Picker popover for Modern Desktop. */
export function ModernDateField({
  p,
  label = 'Data',
  value,
  onChange,
}: {
  p: ModernPalette;
  label?: string;
  value: string;
  onChange: (isoDate: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const initialMonth = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value.slice(0, 7) : toIsoDate(new Date()).slice(0, 7);
  const [viewMonth, setViewMonth] = useState(initialMonth);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  const todayIso = toIsoDate(new Date());
  const [yStr, mStr] = viewMonth.split('-');
  const year = Number(yStr);
  const monthIdx = Number(mStr) - 1;
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const firstDow = (new Date(year, monthIdx, 1).getDay() + 6) % 7;

  const pick = (iso: string) => {
    onChange(iso);
    setViewMonth(iso.slice(0, 7));
    setOpen(false);
  };

  return (
    <div ref={wrapRef} style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 5 }}>
      <span style={{ fontSize: 12, fontWeight: 600, color: p.muted }}>{label}</span>
      <button
        type="button"
        onClick={() => {
          if (!open && /^\d{4}-\d{2}-\d{2}$/.test(value)) setViewMonth(value.slice(0, 7));
          setOpen((v) => !v);
        }}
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
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        <Calendar size={14} color={p.muted} />
        <span style={{ flex: 1, textAlign: 'left' }}>{formatBRDate(value)}</span>
        <ChevronDown size={14} color={p.muted} />
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            marginTop: 6,
            width: 268,
            zIndex: 60,
            background: p.surface,
            border: `1px solid ${p.border}`,
            borderRadius: 14,
            padding: 12,
            boxShadow: '0 14px 36px rgba(0,0,0,0.22)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', gap: 5 }}>
            {([
              ['Ontem', shiftDays(-1)],
              ['Hoje', todayIso],
              ['Amanhã', shiftDays(1)],
            ] as const).map(([lbl, iso]) => {
              const active = value === iso;
              return (
                <button
                  key={lbl}
                  type="button"
                  onClick={() => pick(iso)}
                  style={{
                    flex: 1,
                    height: 26,
                    borderRadius: 99,
                    border: `1px solid ${active ? p.primary : p.border}`,
                    background: active ? p.primary : p.surfaceAlt,
                    color: active ? p.onPrimary : p.ink,
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {lbl}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <button
              type="button"
              onClick={() => setViewMonth(addMonthsToKey(viewMonth, -1))}
              style={{ width: 26, height: 26, borderRadius: 8, border: `1px solid ${p.border}`, background: p.surfaceAlt, color: p.ink, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
            >
              <ChevronLeft size={14} />
            </button>
            <strong style={{ fontSize: 12.5, color: p.ink }}>{formatMonthLabel(viewMonth)}</strong>
            <button
              type="button"
              onClick={() => setViewMonth(addMonthsToKey(viewMonth, 1))}
              style={{ width: 26, height: 26, borderRadius: 8, border: `1px solid ${p.border}`, background: p.surfaceAlt, color: p.ink, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
            >
              <ChevronRight size={14} />
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2, textAlign: 'center' }}>
            {WEEKDAYS.map((w, i) => (
              <span key={i} style={{ fontSize: 10.5, fontWeight: 700, color: p.muted, paddingBottom: 4 }}>{w}</span>
            ))}
            {Array.from({ length: firstDow }, (_, idx) => <span key={`e-${idx}`} />)}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const d = i + 1;
              const iso = `${viewMonth}-${String(d).padStart(2, '0')}`;
              const sel = value === iso;
              const today = todayIso === iso;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => pick(iso)}
                  style={{
                    height: 30,
                    borderRadius: 8,
                    border: !sel && today ? `1px solid ${p.blue}` : '1px solid transparent',
                    background: sel ? p.primary : 'transparent',
                    color: sel ? p.onPrimary : today ? p.blue : p.ink,
                    fontSize: 12,
                    fontWeight: sel || today ? 800 : 500,
                    cursor: 'pointer',
                  }}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
