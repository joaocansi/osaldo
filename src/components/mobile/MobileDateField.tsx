import { Calendar } from 'lucide-react';
import { todayIso } from '../../api/types';
import type { ClassicPalette } from '../../theme/classicTokens';

interface MobileDateFieldProps {
  label: string;
  value: string;
  onChange: (isoDate: string) => void;
  palette: ClassicPalette;
}

function yesterdayIso(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Mobile-ergonomic date control offering 1-tap `Hoje` / `Ontem` chips alongside
 * the platform's native OS calendar picker (`<input type="date">`).
 */
export function MobileDateField({ label, value, onChange, palette }: MobileDateFieldProps) {
  const today = todayIso();
  const yesterday = yesterdayIso();

  const chip = (text: string, targetIso: string) => {
    const active = value === targetIso;
    return (
      <button
        type="button"
        onClick={() => onChange(targetIso)}
        style={{
          height: 42,
          padding: '0 12px',
          borderRadius: 4,
          border: `1px solid ${active ? palette.accentBg : palette.border}`,
          background: active ? palette.accentBg : palette.bg,
          color: active ? palette.accentInk : palette.ink,
          fontSize: 12.5,
          fontWeight: 700,
          cursor: 'pointer',
        }}
      >
        {text}
      </button>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5, width: '100%' }}>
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

      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {chip('Hoje', today)}
        {chip('Ontem', yesterday)}
        <label
          style={{
            flex: 1,
            height: 42,
            padding: '0 10px',
            borderRadius: 4,
            border: `1px solid ${palette.border}`,
            background: palette.bg,
            color: palette.ink,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
          }}
        >
          <input
            type="date"
            value={value}
            onChange={(e) => e.target.value && onChange(e.target.value)}
            className="mono"
            style={{
              flex: 1,
              border: 'none',
              background: 'transparent',
              color: palette.ink,
              fontSize: 13,
              fontWeight: 600,
              outline: 'none',
            }}
          />
          <Calendar size={15} color={palette.accentBg} />
        </label>
      </div>
    </div>
  );
}
