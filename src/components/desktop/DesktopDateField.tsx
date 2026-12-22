import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatMonthLabel, formatShortDate, shiftMonthKey } from '../../api/types';
import type { ClassicPalette } from '../../theme/classicTokens';

interface DesktopDateFieldProps {
  label: string;
  value: string;
  onChange: (isoDate: string) => void;
  palette: ClassicPalette;
}

/** Interactive Desktop Classic date field with inline calendar popover. */
export function DesktopDateField({ label, value, onChange, palette }: DesktopDateFieldProps) {
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(value.slice(0, 7));
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setViewMonth(value.slice(0, 7));
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  const [y, m] = viewMonth.split('-').map(Number);
  const firstWeekday = new Date(y, m - 1, 1).getDay();
  const totalDays = new Date(y, m, 0).getDate();
  const cells: Array<number | null> = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: totalDays }, (_, i) => i + 1),
  ];

  return (
    <div ref={ref} style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 4, width: '100%' }}>
      <span
        style={{
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: '0.04em',
          textTransform: 'uppercase',
          color: palette.muted,
        }}
      >
        {label}
      </span>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: 36,
          padding: '0 10px',
          borderRadius: 3,
          border: `1px solid ${open ? palette.accentBg : palette.border}`,
          background: palette.bg,
          color: palette.ink,
          cursor: 'pointer',
        }}
      >
        <span className="mono" style={{ fontSize: 12.5, fontWeight: 600 }}>
          {formatShortDate(value)}
        </span>
        <Calendar size={14} color={palette.muted} />
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            width: 264,
            zIndex: 90,
            background: palette.bg,
            border: `1px solid ${palette.border}`,
            borderRadius: 4,
            boxShadow: '0 12px 30px rgba(0,0,0,0.2)',
            padding: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <button
              type="button"
              onClick={() => setViewMonth(shiftMonthKey(viewMonth, -1))}
              style={{ border: `1px solid ${palette.border}`, background: palette.bg, color: palette.ink, borderRadius: 2, padding: 3, cursor: 'pointer' }}
            >
              <ChevronLeft size={13} />
            </button>
            <span style={{ fontSize: 12, fontWeight: 700, color: palette.ink }}>{formatMonthLabel(viewMonth)}</span>
            <button
              type="button"
              onClick={() => setViewMonth(shiftMonthKey(viewMonth, 1))}
              style={{ border: `1px solid ${palette.border}`, background: palette.bg, color: palette.ink, borderRadius: 2, padding: 3, cursor: 'pointer' }}
            >
              <ChevronRight size={13} />
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2, textAlign: 'center', marginBottom: 4 }}>
            {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => (
              <span key={i} style={{ fontSize: 10, fontWeight: 700, color: palette.muted }}>
                {d}
              </span>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2 }}>
            {cells.map((day, i) => {
              if (!day) return <span key={`e-${i}`} />;
              const iso = `${viewMonth}-${String(day).padStart(2, '0')}`;
              const selected = iso === value;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => {
                    onChange(iso);
                    setOpen(false);
                  }}
                  className="mono"
                  style={{
                    height: 28,
                    borderRadius: 2,
                    border: 'none',
                    background: selected ? palette.accentBg : 'transparent',
                    color: selected ? palette.accentInk : palette.ink,
                    fontSize: 11.5,
                    fontWeight: selected ? 700 : 500,
                    cursor: 'pointer',
                  }}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
