import { CalendarRange } from 'lucide-react';
import { formatMonthLabel } from '../../api/types';
import type { RangePreset } from '../../hooks/useAnalyticsRange';
import type { ClassicPalette } from '../../theme/classicTokens';
import { MonthYearPicker } from './MonthYearPicker';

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

const FIXED_PRESETS: Array<{ id: Exclude<RangePreset, 'custom'>; label: string; short: string }> = [
  { id: '1m', label: '1 mês', short: '1M' },
  { id: '3m', label: 'Últimos 3 meses', short: '3M' },
  { id: '6m', label: 'Últimos 6 meses', short: '6M' },
  { id: '12m', label: '12 meses', short: '12M' },
];

function countInclusiveMonths(start: string, end: string): number {
  const [sy, sm] = start.split('-').map(Number);
  const [ey, em] = end.split('-').map(Number);
  if (!sy || !sm || !ey || !em) return 1;
  return Math.abs((ey - sy) * 12 + (em - sm)) + 1;
}

/**
 * Multi-month range selector (`1M | 3M | 6M | 12M | Personalizado`) shared across
 * Desktop Análises and Mobile Análises & Metas.
 *
 * When `Personalizado` is active, the `De / até` range pickers attach directly inside
 * the same accented container as the `Personalizado` option so the visual ownership
 * is immediate and never floats across the screen.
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
  const monthCount = countInclusiveMonths(startMonth, endMonth);
  const rangeSummary =
    startMonth === endMonth
      ? formatMonthLabel(endMonth)
      : `${formatMonthLabel(startMonth, true)} – ${formatMonthLabel(endMonth, true)} · ${monthCount} meses`;

  if (compact) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          padding: '8px 12px',
          background: palette.toolbar,
          borderBottom: `1px solid ${palette.border}`,
        }}
      >
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 5 }}>
          {FIXED_PRESETS.map((item) => {
            const active = preset === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectPreset(item.id)}
                style={{
                  padding: '6px 4px',
                  borderRadius: 3,
                  border: `1px solid ${active ? palette.accentBg : palette.border}`,
                  background: active ? palette.accentBg : palette.bg,
                  color: active ? palette.accentInk : palette.ink,
                  fontSize: 11.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {item.short}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => onSelectPreset('custom')}
            style={{
              padding: '6px 4px',
              borderRadius: 3,
              border: `1px solid ${preset === 'custom' ? palette.accentBg : palette.border}`,
              background: preset === 'custom' ? palette.accentBg : palette.bg,
              color: preset === 'custom' ? palette.accentInk : palette.ink,
              fontSize: 11.5,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Período
          </button>
        </div>

        {preset === 'custom' ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              padding: '8px 10px',
              borderRadius: 4,
              border: `1px solid ${palette.blueBorder}`,
              borderLeft: `3px solid ${palette.accentFg}`,
              background: palette.blueBg,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: 10.5,
                  fontWeight: 700,
                  color: palette.blue,
                  letterSpacing: '0.02em',
                }}
              >
                <CalendarRange size={12} /> PERÍODO PERSONALIZADO
              </span>
              <span className="tabular" style={{ fontSize: 11, fontWeight: 600, color: palette.muted }}>
                {monthCount} {monthCount === 1 ? 'mês' : 'meses'}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600, color: palette.muted }}>De</span>
              <MonthYearPicker
                value={customStart}
                onChange={onChangeCustomStart}
                palette={palette}
                compact
                title="Mês inicial"
              />
              <span style={{ fontSize: 11.5, fontWeight: 600, color: palette.muted }}>até</span>
              <MonthYearPicker
                value={customEnd}
                onChange={onChangeCustomEnd}
                palette={palette}
                compact
                title="Mês final"
              />
            </div>
          </div>
        ) : (
          <span className="tabular" style={{ fontSize: 11.5, fontWeight: 600, color: palette.muted }}>
            {rangeSummary}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 10,
        padding: '8px 14px',
        background: palette.toolbar,
        borderBottom: `1px solid ${palette.border}`,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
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

        {FIXED_PRESETS.map((item) => {
          const active = preset === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPreset(item.id)}
              className={`ledger-chip ${active ? 'ledger-chip--active' : ''}`}
              style={{
                height: 30,
                padding: '0 10px',
                borderRadius: 3,
                border: `1px solid ${active ? palette.accentBg : palette.border}`,
                background: active ? palette.accentBg : palette.bg,
                color: active ? palette.accentInk : palette.ink,
                fontSize: 11.5,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {item.label}
            </button>
          );
        })}

        {preset === 'custom' ? (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              borderRadius: 4,
              border: `1.5px solid ${palette.accentFg}`,
              background: palette.blueBg,
              boxShadow: palette.dark
                ? `0 0 0 2px ${palette.focusRingSoft}`
                : '0 0 0 2px rgba(27, 46, 75, 0.08)',
            }}
          >
            <button
              type="button"
              onClick={() => onSelectPreset('custom')}
              style={{
                height: 28,
                padding: '0 10px',
                border: 'none',
                borderRadius: '2px 0 0 2px',
                background: palette.accentBg,
                color: palette.accentInk,
                fontSize: 11.5,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Personalizado
            </button>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '2px 8px',
              }}
            >
              <span style={{ fontSize: 11, fontWeight: 600, color: palette.muted }}>De</span>
              <MonthYearPicker
                value={customStart}
                onChange={onChangeCustomStart}
                palette={palette}
                title="Mês inicial"
              />
              <span style={{ fontSize: 11, fontWeight: 600, color: palette.muted }}>até</span>
              <MonthYearPicker
                value={customEnd}
                onChange={onChangeCustomEnd}
                palette={palette}
                title="Mês final"
              />
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onSelectPreset('custom')}
            className="ledger-chip"
            style={{
              height: 30,
              padding: '0 10px',
              borderRadius: 3,
              border: `1px solid ${palette.border}`,
              background: palette.bg,
              color: palette.ink,
              fontSize: 11.5,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Personalizado
          </button>
        )}
      </div>

      <span className="tabular" style={{ fontSize: 11.5, fontWeight: 600, color: palette.muted }}>
        {rangeSummary}
      </span>
    </div>
  );
}
