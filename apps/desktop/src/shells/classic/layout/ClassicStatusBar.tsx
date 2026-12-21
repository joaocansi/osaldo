import type { ClassicPalette } from '@saldo/design-tokens';

/** 26px bottom keyboard-shortcut and sync status bar for Ledger Classic. */
export function ClassicStatusBar({ p }: { p: ClassicPalette }) {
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
      <span>Local-first · Dados interoperáveis (Classic ↔ Modern)</span>
      <span>Alt+1–8 Abas · F2 Novo · F3 Transferir · Ctrl+K Consultas</span>
    </footer>
  );
}
