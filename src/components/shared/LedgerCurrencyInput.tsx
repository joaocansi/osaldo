import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import {
  useRef,
  type FocusEventHandler,
  type HTMLAttributes,
  type KeyboardEventHandler,
  type Ref,
} from 'react';
import { formatPlainNumber } from '../../api/types';
import type { ClassicPalette } from '../../theme/classicTokens';

interface LedgerCurrencyInputProps {
  label?: string;
  valueCents: number;
  onChangeCents: (cents: number) => void;
  palette: ClassicPalette;
  large?: boolean;
  autoFocus?: boolean;
  enterKeyHint?: HTMLAttributes<HTMLInputElement>['enterKeyHint'];
  onKeyDown?: KeyboardEventHandler<HTMLInputElement>;
  onFocus?: FocusEventHandler<HTMLInputElement>;
  onBlur?: FocusEventHandler<HTMLInputElement>;
  inputRef?: Ref<HTMLInputElement>;
  id?: string;
  name?: string;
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
    height: 48,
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
  fontSize: 20,
  fontWeight: 800,
  padding: 0,
  minWidth: 0,
};

function pinCaretToEnd(el: HTMLInputElement | null) {
  if (!el) return;
  window.requestAnimationFrame(() => {
    if (document.activeElement !== el) return;
    const len = el.value.length;
    try {
      el.setSelectionRange(len, len);
    } catch {
      // Ignore environments that disallow selection updates.
    }
  });
}

/**
 * Strict integer-cent BRL currency input backed by Material UI `TextField` + `InputAdornment`.
 * Uses CSS variables & static module-level `sx` objects so typing causes zero Emotion rule churn,
 * and pins the caret to the end so Android/iOS WebView IME keyboards never jump mid-number.
 */
export function LedgerCurrencyInput({
  label,
  valueCents,
  onChangeCents,
  palette,
  large = false,
  autoFocus = false,
  enterKeyHint,
  onKeyDown,
  onFocus,
  onBlur,
  inputRef,
  id,
  name,
}: LedgerCurrencyInputProps) {
  const localRef = useRef<HTMLInputElement | null>(null);

  const assignRef = (node: HTMLInputElement | null) => {
    localRef.current = node;
    if (typeof inputRef === 'function') {
      inputRef(node);
    } else if (inputRef && 'current' in inputRef) {
      (inputRef as { current: HTMLInputElement | null }).current = node;
    }
  };

  const handleChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 12);
    onChangeCents(digits ? Number(digits) : 0);
    pinCaretToEnd(localRef.current);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, width: '100%', minWidth: 0 }}>
      {label && (
        <label
          htmlFor={id}
          style={{
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            color: palette.muted,
          }}
        >
          {label}
        </label>
      )}
      <TextField
        id={id}
        name={name}
        type="text"
        size="small"
        fullWidth
        variant="outlined"
        autoFocus={autoFocus}
        autoComplete="off"
        inputRef={assignRef}
        value={formatPlainNumber(valueCents)}
        onChange={(e) => handleChange(e.target.value)}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start" sx={ADORNMENT_SX}>
                <span
                  className="tabular"
                  style={{ fontSize: large ? 15 : 13, fontWeight: 700, color: palette.muted }}
                >
                  R$
                </span>
              </InputAdornment>
            ),
          },
          htmlInput: {
            inputMode: 'numeric',
            pattern: '[0-9]*',
            enterKeyHint,
            autoCorrect: 'off',
            autoCapitalize: 'off',
            spellCheck: false,
            className: 'tabular',
            onKeyDown,
            onFocus: (e: React.FocusEvent<HTMLInputElement>) => {
              pinCaretToEnd(e.currentTarget);
              onFocus?.(e);
            },
            onClick: (e: React.MouseEvent<HTMLInputElement>) => {
              pinCaretToEnd(e.currentTarget);
            },
            onBlur,
            style: large ? LARGE_INPUT_STYLE : REGULAR_INPUT_STYLE,
          },
        }}
        sx={large ? LARGE_CURRENCY_SX : REGULAR_CURRENCY_SX}
      />
    </div>
  );
}
