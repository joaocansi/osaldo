import { AlertCircle, Clock, RefreshCw, ShieldCheck } from 'lucide-react';
import { memo } from 'react';
import type { SyncPhase, SyncStatusDto } from '../../api/types';
import type { ClassicPalette } from '../../theme/classicTokens';

interface DesktopStatusBarProps {
  sync?: SyncStatusDto | null;
  syncPhase?: SyncPhase;
  onSyncNow?: () => void;
  palette: ClassicPalette;
}

/** Bottom 26px Desktop status bar with live sync status and human-friendly copy. */
export const DesktopStatusBar = memo(function DesktopStatusBar({
  sync,
  syncPhase = 'idle',
  onSyncNow,
  palette,
}: DesktopStatusBarProps) {
  const connected = Boolean(sync?.connected);
  const hasError = connected && (syncPhase === 'error' || Boolean(sync?.error));

  let icon = <ShieldCheck size={12} color={connected ? palette.green : palette.muted} />;
  let statusText = 'Dados locais · Sincronização desativada';
  let textColor = palette.muted;

  if (connected) {
    if (syncPhase === 'syncing') {
      icon = <RefreshCw size={12} color={palette.blue} className="anim-spin" />;
      statusText = 'Sincronizando com o Google Drive...';
      textColor = palette.blue;
    } else if (syncPhase === 'pending') {
      icon = <Clock size={12} color={palette.amber} />;
      statusText = sync?.autoSync
        ? 'Alterações pendentes · sincronizando em instantes...'
        : 'Alterações pendentes · clique para sincronizar';
      textColor = palette.amber;
    } else if (hasError) {
      icon = <AlertCircle size={12} color={palette.red} />;
      statusText = `Erro na sincronização${sync?.error ? ` · ${sync.error}` : ''}`;
      textColor = palette.red;
    } else if ((sync?.conflictCount ?? 0) > 0) {
      icon = <AlertCircle size={12} color={palette.amber} />;
      statusText = `${sync?.conflictCount} conflito(s) de sincronização · abra Configurações`;
      textColor = palette.amber;
    } else {
      statusText = `Dados locais · Sincronizado (AES-256)${sync?.lastSyncedAt ? ` · ${sync.lastSyncedAt}` : ''}`;
    }
  }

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
      <button
        type="button"
        disabled={!connected || syncPhase === 'syncing' || !onSyncNow}
        onClick={onSyncNow}
        title={connected ? 'Clique para sincronizar agora' : undefined}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          background: 'transparent',
          border: 'none',
          padding: 0,
          font: 'inherit',
          color: textColor,
          cursor: connected && syncPhase !== 'syncing' && onSyncNow ? 'pointer' : 'default',
        }}
      >
        {icon}
        <span>{statusText}</span>
      </button>
      <span>Alt+1–8 Abas · F2 Novo · F3 Transferir · Ctrl+K Consultas</span>
    </footer>
  );
});
