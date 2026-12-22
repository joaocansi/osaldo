import { CalendarRange } from 'lucide-react';
import { formatMonthLabel } from '../../api/types';
import type { RangePreset } from '../../hooks/useAnalyticsRange';
import type { ClassicPalette } from '../../theme/classicTokens';

interface PeriodRangeBarProps {
  preset: RangePreset;
  onSelectPreset: (p: RangePreset) => void;
  startMonth: string;
  endMonth: string;
  customStart: string;
  customEnd: string;
  onChangeCustomStart: (v: string) => void;
  onChangeCustomEnd: (v: string) => void;
  palette: ClassicPalette;
  compact?: boolean;
}

const PRESETS: Array<{ id: RangePreset; label: string; short: string }> = [
  { id: '1m', label: '1 mês', short: '1M' },
  { id: '3m', label: 'Últimos 3 meses', short: '3M' },
  { id: '6m', label: 'Últimos 6 meses', short: '6M' },
  { id: '12m', label: '12 meses', short: '12M' },
  { id: 'custom', label: 'Personalizado', short: 'Período' },
];

/**
 * Multi-month range selector (`1M | 3M | 6M | 12M | Personalizado`) shared across
 * Desktop Análises and Mobile Análises & Metas.
 */
export function PeriodRangeBar({
  preset,
  onSelectPreset,
  startMonth,
  endMonth,
  customStart,
  customEnd,
  onChangeCustomStart,
  onChangeCustomEnd,
  palette,
  compact = false,
}: PeriodRangeBarProps) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: compact ? 'column' : 'row',
        alignItems: compact ? 'stretch' : 'center',
        justifyContent: 'space-between',
        gap: 8,
        padding: compact ? '8px 12px' : '8px 14px',
        background: palette.toolbar,
        borderBottom: `1px solid ${palette.border}`,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        {!compact && (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 10.5,
              fontWeight: 700,
              color: palette.muted,
              marginRight: 4,
            }}
          >
            <CalendarRange size={13} /> PERÍODO:
          </span>
        )}
        {PRESETS.map((item) => {
          const active = preset === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPreset(item.id)}
              style={{
                padding: compact ? '5px 9px' : '5px 10px',
                borderRadius: 3,
                border: `1px solid ${active ? palette.accentBg : palette.border}`,
                background: active ? palette.accentBg : palette.bg,
                color: active ? palette.accentInk : palette.ink,
                fontSize: 11.5,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {compact ? item.short : item.label}
            </button>
          );
        })}
      </div>

      {preset === 'custom' ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <input
            type="month"
            value={customStart}
            onChange={(e) => onChangeCustomStart(e.target.value)}
            style={{
              height: 30,
              padding: '0 8px',
              borderRadius: 3,
              border: `1px solid ${palette.border}`,
              background: palette.bg,
              color: palette.ink,
              fontSize: 12,
            }}
          />
          <span style={{ fontSize: 11, color: palette.muted }}>até</span>
          <input
            type="month"
            value={customEnd}
            onChange={(e) => onChangeCustomEnd(e.target.value)}
            style={{
              height: 30,
              padding: '0 8px',
              borderRadius: 3,
              border: `1px solid ${palette.border}`,
              background: palette.bg,
              color: palette.ink,
              fontSize: 12,
            }}
          />
        </div>
      ) : (
        <span style={{ fontSize: 11.5, fontWeight: 700, color: palette.muted }}>
          {startMonth === endMonth
            ? formatMonthLabel(endMonth)
            : `${formatMonthLabel(startMonth, true)} – ${formatMonthLabel(endMonth, true)}`}
        </span>
      )}
    </div>
  );
}
