import { BarChart3, CalendarClock, ChevronRight, Settings, ShieldCheck, Terminal } from 'lucide-react';
import { memo } from 'react';
import type { SyncStatusDto } from '../../api/types';
import type { MobileMainTab } from '../../components/mobile/MobileBottomNav';
import type { ClassicPalette } from '../../theme/classicTokens';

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
      subtitle: 'Raio-X, intervalos (1M–12M), concentração e orçamentos',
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
    <div style={{ flex: 1, overflowY: 'auto', background: palette.canvas, padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ fontSize: 10.5, fontWeight: 700, color: palette.muted, letterSpacing: '0.04em', padding: '2px 2px 4px' }}>
        MENU DO SISTEMA
      </div>

      {items.map(({ tab, title, subtitle, Icon, count }) => (
        <button
          key={tab}
          type="button"
          onClick={() => onSelectTab(tab)}
          style={{
            width: '100%',
            minHeight: 68,
            padding: '10px 12px',
            borderRadius: 4,
            border: `1px solid ${palette.border}`,
            background: palette.bg,
            color: palette.ink,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            textAlign: 'left',
            cursor: 'pointer',
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span
              style={{
                width: 38,
                height: 38,
                borderRadius: 4,
                background: palette.toolbar,
                border: `1px solid ${palette.grid}`,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Icon size={18} color={palette.accentFg} />
            </span>
            <span>
              <span style={{ display: 'block', fontSize: 13.5, fontWeight: 700, color: palette.ink }}>{title}</span>
              <span style={{ display: 'block', fontSize: 11, color: palette.muted, marginTop: 2 }}>{subtitle}</span>
            </span>
          </span>

          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            {count !== undefined && (
              <span
                className="tabular"
                style={{
                  padding: '2px 7px',
                  borderRadius: 3,
                  background: palette.head,
                  border: `1px solid ${palette.border}`,
                  fontSize: 11,
                  fontWeight: 700,
                  color: palette.ink,
                }}
              >
                {count}
              </span>
            )}
            <ChevronRight size={16} color={palette.muted} />
          </span>
        </button>
      ))}

      <div
        style={{
          marginTop: 4,
          padding: '10px 12px',
          borderRadius: 4,
          background: sync.connected ? palette.greenBg : palette.bg,
          border: `1px solid ${sync.connected ? palette.greenBorder : palette.border}`,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          fontSize: 11.5,
          fontWeight: 600,
          color: sync.connected ? palette.green : palette.muted,
        }}
      >
        <ShieldCheck size={15} />
        <span>
          {sync.connected
            ? 'Backup criptografado ativo (AES-256)'
            : 'Dados armazenados apenas neste aparelho'}
        </span>
      </div>
    </div>
  );
});
