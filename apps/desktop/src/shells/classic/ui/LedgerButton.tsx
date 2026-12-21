import type { ClassicPalette } from '@saldo/design-tokens';

/** Exact 30px sharp-bordered Ledger Classic button. */
export function LedgerButton({
  p,
  label,
  onClick,
  primary = false,
  danger = false,
  disabled = false,
  height = 30,
}: {
  p: ClassicPalette;
  label: string;
  onClick?: () => void;
  primary?: boolean;
  danger?: boolean;
  disabled?: boolean;
  height?: number;
}) {
  const bg = danger ? p.red : primary ? p.accentBg : p.bg;
  const fg = danger ? '#FFFFFF' : primary ? p.accentInk : p.ink;
  const bd = danger ? p.red : primary ? p.accentBg : p.border;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      style={{
        height,
        padding: '0 11px',
        background: bg,
        color: fg,
        border: `1px solid ${bd}`,
        borderRadius: 3,
        fontSize: 12.5,
        fontWeight: 600,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.45 : 1,
        whiteSpace: 'nowrap',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {label}
    </button>
  );
}
