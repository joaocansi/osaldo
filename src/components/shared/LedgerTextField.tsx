import TextField from '@mui/material/TextField';
import type { InputHTMLAttributes, Ref } from 'react';
import type { ClassicPalette } from '../../theme/classicTokens';

interface LedgerTextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  palette: ClassicPalette;
  tabular?: boolean;
  tall?: boolean;
  inputRef?: Ref<HTMLInputElement>;
}

// Static module-level sx objects avoid per-render Emotion serialization; borders & colors
// come directly from `MuiOutlinedInput` in `src/theme/muiTheme.ts`.
const REGULAR_FIELD_SX = {
  '& .MuiOutlinedInput-root': { height: 36 },
  '& .MuiOutlinedInput-input': { py: '6px', px: '10px', minWidth: 0 },
} as const;

const TALL_FIELD_SX = {
  '& .MuiOutlinedInput-root': { height: 44, fontSize: 15 },
  '& .MuiOutlinedInput-input': { py: '10px', px: '11px', minWidth: 0 },
} as const;

/** Clean Classic bordered text input backed by Material UI `TextField`. */
export function LedgerTextField({
  label,
  palette,
  tabular = false,
  tall = false,
  inputRef,
  style,
  className,
  value,
  onChange,
  type,
  placeholder,
  disabled,
  autoFocus,
  min,
  max,
  maxLength,
  name,
  id,
  required,
  readOnly,
  autoComplete,
  autoCapitalize,
  autoCorrect,
  spellCheck,
  pattern,
  inputMode,
  enterKeyHint,
  onKeyDown,
  onFocus,
  onBlur,
}: LedgerTextFieldProps) {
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
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
        autoFocus={autoFocus}
        required={required}
        autoComplete={autoComplete}
        inputRef={inputRef}
        size="small"
        fullWidth
        variant="outlined"
        className={className}
        slotProps={{
          htmlInput: {
            min,
            max,
            maxLength,
            readOnly,
            inputMode,
            enterKeyHint,
            autoCapitalize,
            autoCorrect,
            spellCheck,
            pattern,
            className: tabular ? 'tabular' : undefined,
            onKeyDown,
            onFocus,
            onBlur,
            style,
          },
        }}
        sx={tall ? TALL_FIELD_SX : REGULAR_FIELD_SX}
      />
    </div>
  );
}
