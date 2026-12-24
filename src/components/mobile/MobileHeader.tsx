import { Moon, Settings, Sun } from 'lucide-react';
import { memo } from 'react';
import type { ClassicPalette } from '../../theme/classicTokens';
import { MonthStepper } from '../shared/MonthStepper';
import { SaldoMark } from '../shared/SaldoMark';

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
 * Exposes 1-tap Theme toggle and 1-tap Settings access, and hides the month
 * switcher on Menu (`Mais`) and `Configurações`.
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
  return (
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
          height: 50,
          padding: '0 10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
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
            palette={palette}
            compact
          />
        )}

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            aria-label="Alternar tema"
            onClick={onToggleTheme}
            style={{
              width: 34,
              height: 34,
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
            {palette.dark ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button
            type="button"
            aria-label="Configurações"
            onClick={onOpenSettings}
            style={{
              width: 34,
              height: 34,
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
            <Settings size={15} />
          </button>
        </div>
      </div>
    </header>
  );
});
