import { ShieldCheck } from 'lucide-react';
import type { SyncStatusDto } from '../../api/types';
import type { ClassicPalette } from '../../theme/classicTokens';

interface DesktopStatusBarProps {
  sync?: SyncStatusDto | null;
  palette: ClassicPalette;
}

/** Bottom 26px Desktop status bar with human-friendly copy (no technical jargon). */
export function DesktopStatusBar({ sync, palette }: DesktopStatusBarProps) {
  const statusText = sync?.connected
    ? `Dados locais · Sincronizado (AES-256)${sync.lastSyncedAt ? ` · ${sync.lastSyncedAt}` : ''}`
    : 'Dados locais · Sincronização desativada';

  return (
    <footer
      style={{
        height: 26,
        padding: '0 14px',
        background: palette.chrome,
        borderTop: `1px solid ${palette.border}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        fontSize: 11,
        color: palette.muted,
        flexShrink: 0,
      }}
    >
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
        <ShieldCheck size={12} color={sync?.connected ? palette.green : palette.muted} />
        {statusText}
      </span>
      <span>Alt+1–8 Abas · F2 Novo · F3 Transferir · Ctrl+K Consultas</span>
    </footer>
  );
}
