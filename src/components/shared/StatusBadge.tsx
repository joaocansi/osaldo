import { memo, type CSSProperties } from 'react';
import type { ClassicPalette } from '../../theme/classicTokens';

export type BadgeTone = 'green' | 'amber' | 'red' | 'blue' | 'muted';

interface StatusBadgeProps {
  label: string;
  tone: BadgeTone;
  palette: ClassicPalette;
  onClick?: () => void;
  title?: string;
}

/**
 * Crisp bordered Classic accounting badge.
 * Uses zero-overhead semantic HTML instead of per-row MUI `Chip` + dynamic `sx`
 * so dense Razão, Cards, Fixed, and Budget tables render with zero Emotion overhead.
 */
export const StatusBadge = memo(function StatusBadge({
  label,
  tone,
  palette,
  onClick,
  title,
}: StatusBadgeProps) {
  let fg = palette.muted;
  let bg = palette.head;
  let bd = palette.border;
  if (tone === 'green') {
    fg = palette.green;
    bg = palette.greenBg;
    bd = palette.greenBorder;
  } else if (tone === 'amber') {
    fg = palette.amber;
    bg = palette.amberBg;
    bd = palette.amberBorder;
  } else if (tone === 'red') {
    fg = palette.red;
    bg = palette.redBg;
    bd = palette.redBorder;
  } else if (tone === 'blue') {
    fg = palette.blue;
    bg = palette.blueBg;
    bd = palette.blueBorder;
  }

  const baseStyle: CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '2px 6px',
    borderRadius: 2,
    border: `1px solid ${bd}`,
    background: bg,
    color: fg,
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: '0.02em',
    lineHeight: 1.2,
    whiteSpace: 'nowrap',
    verticalAlign: 'middle',
  };

  if (onClick) {
    return (
      <button
        type="button"
        className="ledger-badge-btn"
        title={title ?? 'Clique para alternar situação'}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        style={{
          ...baseStyle,
          cursor: 'pointer',
        }}
      >
        {label}
      </button>
    );
  }

  return (
    <span title={title} style={baseStyle}>
      {label}
    </span>
  );
});
