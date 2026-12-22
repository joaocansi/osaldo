import type { ClassicPalette } from '../../theme/classicTokens';

interface MobileSwitchProps {
  checked: boolean;
  onToggle: () => void;
  palette: ClassicPalette;
  ariaLabel: string;
}

/** Native-feeling Material toggle switch for Mobile Settings. */
export function MobileSwitch({ checked, onToggle, palette, ariaLabel }: MobileSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={onToggle}
      style={{
        width: 48,
        height: 28,
        borderRadius: 14,
        border: 'none',
        padding: 3,
        background: checked ? palette.accentBg : palette.border,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: checked ? 'flex-end' : 'flex-start',
        cursor: 'pointer',
        transition: 'background 140ms ease',
      }}
    >
      <span
        style={{
          width: 22,
          height: 22,
          borderRadius: 11,
          background: checked ? palette.accentInk : '#FFFFFF',
          boxShadow: '0 1px 3px rgba(0,0,0,0.25)',
        }}
      />
    </button>
  );
}
