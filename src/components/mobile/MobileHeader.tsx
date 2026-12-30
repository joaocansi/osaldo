import ButtonBase from '@mui/material/ButtonBase';
import { ChevronLeft, ChevronRight, Eye, EyeOff, Moon, Sun } from 'lucide-react';
import { memo, useState } from 'react';
import { todayIso } from '../../api/types';
import { usePrivacyMode } from '../../hooks/usePrivacyMode';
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
  /** Optional title displayed on non-temporal screens (`MENU`, `CONFIGURAÇÕES`). */
  title?: string;
  onToggleTheme: () => void;
  palette: ClassicPalette;
}

/**
 * Persistent Mobile Classic header respecting Android/iOS top safe-area insets.
 * Uses the compact Saldo emblem on temporal views so `< Dez 2026 >` breathes comfortably
 * even on 360px screens, paired with 1-tap Privacy Mode and Theme toggles.
 */
export const MobileHeader = memo(function MobileHeader({
  monthKey,
  onChangeMonth,
  showMonthStepper,
  title,
  onToggleTheme,
  palette,
}: MobileHeaderProps) {
  const { hidden: privacyHidden, toggle: togglePrivacy } = usePrivacyMode();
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
          <div className="inline-flex min-w-0 items-center gap-2">
            <SaldoMark size={26} />
            {!showMonthStepper && (
              <span className="truncate whitespace-nowrap text-[13.5px] font-extrabold tracking-[0.03em] text-saldo-ink">
                {title ?? 'SALDO'}
              </span>
            )}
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
            <ButtonBase
              type="button"
              aria-label={privacyHidden ? 'Mostrar valores' : 'Ocultar valores'}
              aria-pressed={privacyHidden}
              onClick={() => {
                triggerHaptic('selection');
                togglePrivacy();
              }}
              className={`ledger-btn inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[3px] border transition-transform duration-75 active:scale-95 ${
                privacyHidden
                  ? 'ledger-btn--primary border-saldo-accent-bg bg-saldo-accent-bg text-saldo-accent-ink active:brightness-90'
                  : 'ledger-btn--secondary border-saldo-border bg-saldo-bg text-saldo-ink active:bg-saldo-hover-surface'
              }`}
            >
              {privacyHidden ? <EyeOff size={16} /> : <Eye size={16} />}
            </ButtonBase>

            <ButtonBase
              type="button"
              aria-label="Alternar tema"
              onClick={() => {
                triggerHaptic('selection');
                onToggleTheme();
              }}
              className="ledger-btn ledger-btn--secondary inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[3px] border border-saldo-border bg-saldo-bg text-saldo-ink transition-transform duration-75 active:scale-95 active:bg-saldo-hover-surface"
            >
              {palette.dark ? <Sun size={16} /> : <Moon size={16} />}
            </ButtonBase>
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
          <ButtonBase
            type="button"
            aria-label="Ano anterior"
            onClick={() => {
              triggerHaptic('selection');
              setPickerYear((y) => y - 1);
            }}
            className="ledger-btn ledger-btn--secondary inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[3px] border border-saldo-border bg-saldo-bg text-saldo-ink transition-transform duration-75 active:scale-95 active:bg-saldo-hover-surface"
          >
            <ChevronLeft size={18} />
          </ButtonBase>
          <span className="tabular text-base font-extrabold text-saldo-ink">{pickerYear}</span>
          <ButtonBase
            type="button"
            aria-label="Próximo ano"
            onClick={() => {
              triggerHaptic('selection');
              setPickerYear((y) => y + 1);
            }}
            className="ledger-btn ledger-btn--secondary inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[3px] border border-saldo-border bg-saldo-bg text-saldo-ink transition-transform duration-75 active:scale-95 active:bg-saldo-hover-surface"
          >
            <ChevronRight size={18} />
          </ButtonBase>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {SHORT_MONTHS.map((label, idx) => {
            const monthNum = idx + 1;
            const mk = `${pickerYear}-${String(monthNum).padStart(2, '0')}`;
            const isSelected = pickerYear === selectedYear && monthNum === selectedMonth;
            const isTodayMonth = mk === currentMonthKey;
            return (
              <ButtonBase
                key={mk}
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  onChangeMonth(mk);
                  setMonthPickerOpen(false);
                }}
                className={`h-11 cursor-pointer rounded border text-[13px] transition-transform duration-75 active:scale-95 ${
                  isSelected
                    ? 'border-[1.5px] border-saldo-accent-bg bg-saldo-accent-bg font-bold text-saldo-accent-ink active:brightness-90'
                    : isTodayMonth
                      ? 'border-[1.5px] border-saldo-accent-fg bg-saldo-toolbar font-bold text-saldo-ink active:bg-saldo-hover-surface'
                      : 'border-saldo-border bg-saldo-toolbar font-semibold text-saldo-ink active:bg-saldo-hover-surface'
                }`}
              >
                {label}
              </ButtonBase>
            );
          })}
        </div>
      </AdaptiveModal>
    </>
  );
});
