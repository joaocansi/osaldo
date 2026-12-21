import { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { addMonthsToKey, formatMonthLabel, toIsoDate } from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';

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

/** Sharp accounting Calendar Date Picker popover for Ledger Classic Desktop. */
export function LedgerDateField({
  p,
  label = 'Data',
  value,
  onChange,
}: {
  p: ClassicPalette;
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
    <div ref={wrapRef} style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 4 }}>
      <span style={{ fontSize: 11, fontWeight: 700, color: p.muted }}>{label}</span>
      <button
        type="button"
        onClick={() => {
          if (!open && /^\d{4}-\d{2}-\d{2}$/.test(value)) setViewMonth(value.slice(0, 7));
          setOpen((v) => !v);
        }}
        style={{
          height: 30,
          padding: '0 8px',
          borderRadius: 3,
          border: `1px solid ${open ? p.accentBg : p.border}`,
          background: p.bg,
          color: p.ink,
          fontSize: 12.5,
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          cursor: 'pointer',
        }}
      >
        <Calendar size={13} color={p.muted} />
        <span style={{ flex: 1, textAlign: 'left' }}>{formatBRDate(value)}</span>
        <ChevronDown size={12} color={p.muted} />
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            marginTop: 4,
            width: 248,
            zIndex: 60,
            background: p.bg,
            border: `1px solid ${p.border}`,
            borderRadius: 3,
            padding: 10,
            boxShadow: '0 10px 24px rgba(0,0,0,0.2)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', gap: 4 }}>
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
                    height: 24,
                    borderRadius: 3,
                    border: `1px solid ${active ? p.accentBg : p.border}`,
                    background: active ? p.accentBg : p.rowOdd,
                    color: active ? p.accentInk : p.ink,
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
              style={{ width: 24, height: 24, borderRadius: 3, border: `1px solid ${p.border}`, background: p.toolbar, color: p.ink, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
            >
              <ChevronLeft size={13} />
            </button>
            <strong style={{ fontSize: 12, color: p.ink }}>{formatMonthLabel(viewMonth)}</strong>
            <button
              type="button"
              onClick={() => setViewMonth(addMonthsToKey(viewMonth, 1))}
              style={{ width: 24, height: 24, borderRadius: 3, border: `1px solid ${p.border}`, background: p.toolbar, color: p.ink, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
            >
              <ChevronRight size={13} />
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2, textAlign: 'center' }}>
            {WEEKDAYS.map((w, i) => (
              <span key={i} style={{ fontSize: 10, fontWeight: 800, color: p.muted, paddingBottom: 3 }}>{w}</span>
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
                    height: 26,
                    borderRadius: 2,
                    border: !sel && today ? `1px solid ${p.blue}` : '1px solid transparent',
                    background: sel ? p.accentBg : 'transparent',
                    color: sel ? p.accentInk : today ? p.blue : p.ink,
                    fontSize: 11.5,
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
