import { ChevronLeft, ChevronRight, Moon, Settings, Sun } from 'lucide-react';
import { memo, useState } from 'react';
import { todayIso } from '../../api/types';
import type { ClassicPalette } from '../../theme/classicTokens';
import { triggerHaptic } from '../../utils/haptics';
import { AdaptiveModal } from '../shared/AdaptiveModal';
import { LedgerButton } from '../shared/LedgerButton';
import { MonthStepper } from '../shared/MonthStepper';
import { SaldoMark } from '../shared/SaldoMark';

const SHORT_MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

interface MobileHeaderProps {
  monthKey: string;
  onChangeMonth: (next: string) => void;
  /** Hide month selector on non-temporal views such as Menu (`Mais`) and Settings. */
  showMonthStepper: boolean;
  title?: string;
  settingsActive?: boolean;
  onOpenSettings: () => void;
  onToggleTheme: () => void;
  palette: ClassicPalette;
}

/**
 * Persistent Mobile Classic header respecting Android/iOS top safe-area insets.
 * Exposes 1-tap Theme toggle and 1-tap Settings access, hides the month switcher
 * on Menu (`Mais`) and `Configurações`, and opens a fast 1-tap month/year jump sheet
 * when tapping the current month label.
 */
export const MobileHeader = memo(function MobileHeader({
  monthKey,
  onChangeMonth,
  showMonthStepper,
  title,
  settingsActive = false,
  onOpenSettings,
  onToggleTheme,
  palette,
}: MobileHeaderProps) {
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(() => Number(monthKey.split('-')[0]) || new Date().getFullYear());

  const currentMonthKey = todayIso().slice(0, 7);
  const [selectedYear, selectedMonth] = monthKey.split('-').map(Number);

  const openPicker = () => {
    setPickerYear(selectedYear || new Date().getFullYear());
    setMonthPickerOpen(true);
  };

  return (
    <>
      <header
        className="safe-top"
        style={{
          background: palette.chrome,
          borderBottom: `1px solid ${palette.border}`,
          flexShrink: 0,
        }}
      >
        <div
          style={{
            height: 52,
            padding: '0 10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
          }}
        >
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
            <SaldoMark size={22} />
            <span
              style={{
                fontSize: 13.5,
                fontWeight: 800,
                letterSpacing: '0.03em',
                color: palette.ink,
                whiteSpace: 'nowrap',
              }}
            >
              {title ?? 'SALDO'}
            </span>
          </div>

          {showMonthStepper && (
            <MonthStepper
              monthKey={monthKey}
              onChangeMonth={onChangeMonth}
              onPressLabel={openPicker}
              palette={palette}
              compact
            />
          )}

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              aria-label="Alternar tema"
              onClick={() => {
                triggerHaptic('selection');
                onToggleTheme();
              }}
              style={{
                width: 36,
                height: 36,
                borderRadius: 3,
                border: `1px solid ${palette.border}`,
                background: palette.bg,
                color: palette.ink,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              {palette.dark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button
              type="button"
              aria-label="Configurações"
              onClick={() => {
                triggerHaptic('selection');
                onOpenSettings();
              }}
              style={{
                width: 36,
                height: 36,
                borderRadius: 3,
                border: `1px solid ${settingsActive ? palette.accentBg : palette.border}`,
                background: settingsActive ? palette.accentBg : palette.bg,
                color: settingsActive ? palette.accentInk : palette.ink,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <Settings size={16} />
            </button>
          </div>
        </div>
      </header>

      <AdaptiveModal
        platform="mobile"
        open={monthPickerOpen}
        title="Selecionar período"
        onClose={() => setMonthPickerOpen(false)}
        palette={palette}
        footer={
          <LedgerButton
            palette={palette}
            variant="primary"
            fullWidth
            style={{ minHeight: 42 }}
            onClick={() => {
              triggerHaptic('selection');
              onChangeMonth(currentMonthKey);
              setMonthPickerOpen(false);
            }}
          >
            Ir para mês atual
          </LedgerButton>
        }
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '4px 0 6px',
          }}
        >
          <button
            type="button"
            aria-label="Ano anterior"
            onClick={() => {
              triggerHaptic('selection');
              setPickerYear((y) => y - 1);
            }}
            style={{
              width: 40,
              height: 40,
              borderRadius: 3,
              border: `1px solid ${palette.border}`,
              background: palette.bg,
              color: palette.ink,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <ChevronLeft size={18} />
          </button>
          <span className="tabular" style={{ fontSize: 16, fontWeight: 800, color: palette.ink }}>
            {pickerYear}
          </span>
          <button
            type="button"
            aria-label="Próximo ano"
            onClick={() => {
              triggerHaptic('selection');
              setPickerYear((y) => y + 1);
            }}
            style={{
              width: 40,
              height: 40,
              borderRadius: 3,
              border: `1px solid ${palette.border}`,
              background: palette.bg,
              color: palette.ink,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <ChevronRight size={18} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
          {SHORT_MONTHS.map((label, idx) => {
            const monthNum = idx + 1;
            const mk = `${pickerYear}-${String(monthNum).padStart(2, '0')}`;
            const isSelected = pickerYear === selectedYear && monthNum === selectedMonth;
            const isTodayMonth = mk === currentMonthKey;
            return (
              <button
                key={mk}
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  onChangeMonth(mk);
                  setMonthPickerOpen(false);
                }}
                style={{
                  height: 44,
                  borderRadius: 4,
                  border: isSelected
                    ? `1.5px solid ${palette.accentBg}`
                    : isTodayMonth
                      ? `1.5px solid ${palette.accentFg}`
                      : `1px solid ${palette.border}`,
                  background: isSelected ? palette.accentBg : palette.toolbar,
                  color: isSelected ? palette.accentInk : palette.ink,
                  fontSize: 13,
                  fontWeight: isSelected || isTodayMonth ? 700 : 600,
                  cursor: 'pointer',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </AdaptiveModal>
    </>
  );
});
