import ButtonBase from '@mui/material/ButtonBase';
import { BarChart3, CalendarClock, ChevronRight, Settings, ShieldCheck, Terminal } from 'lucide-react';
import { memo } from 'react';
import type { SyncStatusDto } from '../../api/types';
import type { MobileMainTab } from '../../components/mobile/MobileBottomNav';
import type { ClassicPalette } from '../../theme/classicTokens';
import { triggerHaptic } from '../../utils/haptics';

interface MobileMoreViewProps {
  fixedCount: number;
  budgetsCount: number;
  sync: SyncStatusDto;
  palette: ClassicPalette;
  onSelectTab: (tab: MobileMainTab) => void;
}

/**
 * Mobile Classic System Menu (`Mais`).
 * Rendered WITHOUT the month switcher in the header (non-temporal menu).
 */
export const MobileMoreView = memo(function MobileMoreView({
  fixedCount,
  budgetsCount,
  sync,
  palette,
  onSelectTab,
}: MobileMoreViewProps) {
  const items: Array<{
    tab: MobileMainTab;
    title: string;
    subtitle: string;
    Icon: typeof BarChart3;
    count?: number;
  }> = [
    {
      tab: 'analytics',
      title: 'Análises & Metas',
      subtitle: 'Top categorias, intervalos (1M–12M), raio-X e metas',
      Icon: BarChart3,
      count: budgetsCount,
    },
    {
      tab: 'fixed',
      title: 'Fixos & Parcelados',
      subtitle: 'Despesas mensais contínuas e parcelas do mês',
      Icon: CalendarClock,
      count: fixedCount,
    },
    {
      tab: 'consultas',
      title: 'Consultas & Comando',
      subtitle: 'Perguntas diretas sobre saldos, gastos e faturas',
      Icon: Terminal,
    },
    {
      tab: 'settings',
      title: 'Configurações',
      subtitle: 'Tema Claro/Escuro, Perfil, Google Drive e IA',
      Icon: Settings,
    },
  ];

  return (
    <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto overscroll-y-contain bg-saldo-canvas p-3">
      <div className="px-0.5 pt-0.5 pb-1 text-[10.5px] font-bold tracking-[0.04em] text-saldo-muted">
        MENU DO SISTEMA
      </div>

      {items.map(({ tab, title, subtitle, Icon, count }) => (
        <ButtonBase
          key={tab}
          type="button"
          onClick={() => {
            triggerHaptic('selection');
            onSelectTab(tab);
          }}
          className="flex min-h-[68px] w-full cursor-pointer items-center justify-between gap-2.5 rounded border border-saldo-border bg-saldo-bg px-3 py-2.5 text-left text-saldo-ink transition-transform duration-75 active:scale-[0.99] active:bg-saldo-hover-row"
        >
          <span className="flex min-w-0 items-center gap-3">
            <span className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded border border-saldo-grid bg-saldo-toolbar">
              <Icon size={18} color={palette.accentFg} />
            </span>
            <span className="min-w-0">
              <span className="block text-[13.5px] font-bold text-saldo-ink">{title}</span>
              <span className="mt-0.5 block text-[11px] text-saldo-muted">{subtitle}</span>
            </span>
          </span>

          <span className="inline-flex shrink-0 items-center gap-2">
            {count !== undefined && (
              <span className="tabular rounded-[3px] border border-saldo-border bg-saldo-head px-2 py-0.5 text-[11px] font-bold text-saldo-ink">
                {count}
              </span>
            )}
            <ChevronRight size={16} color={palette.muted} />
          </span>
        </ButtonBase>
      ))}

      <div
        className={`mt-1 flex items-center gap-2 rounded border px-3 py-2.5 text-[11.5px] font-semibold ${
          sync.connected
            ? 'border-saldo-green-border bg-saldo-green-bg text-saldo-green'
            : 'border-saldo-border bg-saldo-bg text-saldo-muted'
        }`}
      >
        <ShieldCheck size={15} className="shrink-0" />
        <span>
          {sync.connected
            ? 'Backup criptografado ativo (AES-256)'
            : 'Dados armazenados apenas neste aparelho'}
        </span>
      </div>
    </div>
  );
});
