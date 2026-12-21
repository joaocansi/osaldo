import type { ClassicPalette } from '@saldo/design-tokens';
import { useDriveSync } from '@saldo/shared-hooks';

/** 26px bottom keyboard-shortcut and live Google Drive sync status bar for Ledger Classic. */
export function ClassicStatusBar({ p }: { p: ClassicPalette }) {
  const sync = useDriveSync();
  const syncSummary = sync.enabled
    ? `Drive: ${sync.status === 'synced' ? 'Sincronizado' : sync.status === 'syncing' ? 'Sincronizando…' : sync.status === 'error' ? 'Erro' : 'Pendente'}${sync.accountEmail ? ` (${sync.accountEmail})` : ''}`
    : 'Status: Local';

  return (
    <footer
      style={{
        height: 26,
        padding: '0 12px',
        background: p.chrome,
        borderTop: `1px solid ${p.border}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        fontSize: 11,
        color: p.muted,
      }}
    >
      <span>Local-first · {syncSummary}</span>
      <span>Alt+1–8 Abas · F2 Novo · F3 Transferir · Ctrl+K Consultas</span>
    </footer>
  );
}
