import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import { formatPlainNumber } from '../../api/types';
import type { ClassicPalette } from '../../theme/classicTokens';

interface LedgerCurrencyInputProps {
  label?: string;
  valueCents: number;
  onChangeCents: (cents: number) => void;
  palette: ClassicPalette;
  large?: boolean;
  autoFocus?: boolean;
}

const ADORNMENT_SX = { mr: '6px' } as const;

const REGULAR_CURRENCY_SX = {
  '& .MuiOutlinedInput-root': {
    height: 38,
    px: '10px',
    bgcolor: 'var(--saldo-bg)',
    '& .MuiOutlinedInput-notchedOutline': {
      borderColor: 'var(--saldo-accent-fg)',
      borderWidth: '1.5px',
    },
    '&:hover .MuiOutlinedInput-notchedOutline': {
      borderColor: 'var(--saldo-accent-fg)',
    },
    '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
      borderColor: 'var(--saldo-focus-ring)',
      borderWidth: '1.5px',
    },
  },
} as const;

const LARGE_CURRENCY_SX = {
  '& .MuiOutlinedInput-root': {
    height: 42,
    px: '12px',
    bgcolor: 'var(--saldo-toolbar)',
    '& .MuiOutlinedInput-notchedOutline': {
      borderColor: 'var(--saldo-accent-fg)',
      borderWidth: '1.5px',
    },
    '&:hover .MuiOutlinedInput-notchedOutline': {
      borderColor: 'var(--saldo-accent-fg)',
    },
    '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
      borderColor: 'var(--saldo-focus-ring)',
      borderWidth: '1.5px',
    },
  },
} as const;

const REGULAR_INPUT_STYLE = {
  textAlign: 'right' as const,
  fontSize: 15,
  fontWeight: 700,
  padding: 0,
  minWidth: 0,
};

const LARGE_INPUT_STYLE = {
  textAlign: 'right' as const,
  fontSize: 18,
  fontWeight: 700,
  padding: 0,
  minWidth: 0,
};

/**
 * Strict integer-cent BRL currency input backed by Material UI `TextField` + `InputAdornment`.
 * Uses CSS variables & static module-level `sx` objects so typing causes zero Emotion rule churn.
 */
export function LedgerCurrencyInput({
  label,
  valueCents,
  onChangeCents,
  palette,
  large = false,
  autoFocus = false,
}: LedgerCurrencyInputProps) {
  const handleChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 12);
    onChangeCents(digits ? Number(digits) : 0);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, width: '100%', minWidth: 0 }}>
      {label && (
        <span
          style={{
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            color: palette.muted,
          }}
        >
          {label}
        </span>
      )}
      <TextField
        type="text"
        size="small"
        fullWidth
        variant="outlined"
        autoFocus={autoFocus}
        value={formatPlainNumber(valueCents)}
        onChange={(e) => handleChange(e.target.value)}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start" sx={ADORNMENT_SX}>
                <span
                  className="tabular"
                  style={{ fontSize: large ? 13.5 : 13, fontWeight: 700, color: palette.muted }}
                >
                  R$
                </span>
              </InputAdornment>
            ),
          },
          htmlInput: {
            inputMode: 'numeric',
            className: 'tabular',
            style: large ? LARGE_INPUT_STYLE : REGULAR_INPUT_STYLE,
          },
        }}
        sx={large ? LARGE_CURRENCY_SX : REGULAR_CURRENCY_SX}
      />
    </div>
  );
}
