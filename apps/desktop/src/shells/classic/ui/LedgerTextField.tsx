import type { ClassicPalette } from '@saldo/design-tokens';

/** Sharp 34px Ledger Classic text field with static 11px top label. */
export function LedgerTextField({
  p,
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  mono = false,
  digitsOnly = false,
  maxLength,
  onEnter,
}: {
  p: ClassicPalette;
  label?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: 'text' | 'password' | 'date';
  mono?: boolean;
  digitsOnly?: boolean;
  maxLength?: number;
  onEnter?: () => void;
}) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 4, width: '100%' }}>
      {label && <span style={{ fontSize: 11, fontWeight: 600, color: p.muted }}>{label}</span>}
      <input
        type={type}
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(e) => {
          const next = digitsOnly ? e.target.value.replace(/\D/g, '') : e.target.value;
          onChange(next);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && onEnter) onEnter();
        }}
        style={{
          height: 34,
          padding: '0 10px',
          background: p.bg,
          color: p.ink,
          border: `1px solid ${p.border}`,
          borderRadius: 3,
          fontSize: 12.5,
          fontVariantNumeric: mono ? 'tabular-nums' : undefined,
          outline: 'none',
          width: '100%',
        }}
      />
    </label>
  );
}
