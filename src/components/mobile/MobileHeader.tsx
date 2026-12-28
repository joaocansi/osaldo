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
      <header className="safe-top shrink-0 border-b border-saldo-border bg-saldo-chrome">
        <div className="flex h-[52px] items-center justify-between gap-1.5 px-2.5">
          <div className="inline-flex min-w-0 items-center gap-[7px]">
            <SaldoMark size={22} />
            <span className="whitespace-nowrap text-[13.5px] font-extrabold tracking-[0.03em] text-saldo-ink">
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

          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Alternar tema"
              onClick={() => {
                triggerHaptic('selection');
                onToggleTheme();
              }}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[3px] border border-saldo-border bg-saldo-bg text-saldo-ink"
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
              className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[3px] border ${
                settingsActive
                  ? 'border-saldo-accent-bg bg-saldo-accent-bg text-saldo-accent-ink'
                  : 'border-saldo-border bg-saldo-bg text-saldo-ink'
              }`}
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
            className="min-h-[42px]"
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
        <div className="flex items-center justify-between pt-1 pb-1.5">
          <button
            type="button"
            aria-label="Ano anterior"
            onClick={() => {
              triggerHaptic('selection');
              setPickerYear((y) => y - 1);
            }}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[3px] border border-saldo-border bg-saldo-bg text-saldo-ink"
          >
            <ChevronLeft size={18} />
          </button>
          <span className="tabular text-base font-extrabold text-saldo-ink">{pickerYear}</span>
          <button
            type="button"
            aria-label="Próximo ano"
            onClick={() => {
              triggerHaptic('selection');
              setPickerYear((y) => y + 1);
            }}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[3px] border border-saldo-border bg-saldo-bg text-saldo-ink"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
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
                className={`h-11 cursor-pointer rounded border text-[13px] ${
                  isSelected
                    ? 'border-[1.5px] border-saldo-accent-bg bg-saldo-accent-bg font-bold text-saldo-accent-ink'
                    : isTodayMonth
                      ? 'border-[1.5px] border-saldo-accent-fg bg-saldo-toolbar font-bold text-saldo-ink'
                      : 'border-saldo-border bg-saldo-toolbar font-semibold text-saldo-ink'
                }`}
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
