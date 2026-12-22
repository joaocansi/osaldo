import type { ClassicPalette } from '../../theme/classicTokens';

export type BadgeTone = 'green' | 'amber' | 'red' | 'blue' | 'muted';

interface StatusBadgeProps {
  label: string;
  tone: BadgeTone;
  palette: ClassicPalette;
  onClick?: () => void;
  title?: string;
}

/** Crisp bordered Classic accounting badge (PAGO, PEND, ABERTA, PARCIAL, PAGA, OK, etc.). */
export function StatusBadge({ label, tone, palette, onClick, title }: StatusBadgeProps) {
  const colors = {
    green: { fg: palette.green, bg: palette.greenBg, bd: palette.green },
    amber: { fg: palette.amber, bg: palette.amberBg, bd: palette.amber },
    red: { fg: palette.red, bg: palette.redBg, bd: palette.red },
    blue: { fg: palette.blue, bg: palette.blueBg, bd: palette.blue },
    muted: { fg: palette.muted, bg: palette.head, bd: palette.border },
  }[tone];

  const Tag = onClick ? 'button' : 'span';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      title={title}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2px 6px',
        borderRadius: 2,
        border: `1px solid ${colors.bd}`,
        background: colors.bg,
        color: colors.fg,
        fontSize: 10,
        fontWeight: 700,
        letterSpacing: '0.02em',
        lineHeight: 1.2,
        cursor: onClick ? 'pointer' : 'default',
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </Tag>
  );
}
