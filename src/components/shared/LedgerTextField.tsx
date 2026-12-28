import TextField from '@mui/material/TextField';
import type { ChangeEventHandler, InputHTMLAttributes, Ref } from 'react';
import type { ClassicPalette } from '../../theme/classicTokens';

interface LedgerTextFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  label?: string;
  palette: ClassicPalette;
  tabular?: boolean;
  tall?: boolean;
  multiline?: boolean;
  minRows?: number;
  maxRows?: number;
  inputRef?: Ref<HTMLInputElement>;
  onChange?: ChangeEventHandler<HTMLInputElement | HTMLTextAreaElement>;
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

const REGULAR_MULTILINE_SX = {
  '& .MuiOutlinedInput-root': { minHeight: 36, height: 'auto', py: '6px', px: '10px', alignItems: 'flex-start' },
  '& .MuiOutlinedInput-input': { p: 0, minWidth: 0, lineHeight: 1.4 },
} as const;

const TALL_MULTILINE_SX = {
  '& .MuiOutlinedInput-root': { minHeight: 44, height: 'auto', fontSize: 15, py: '10px', px: '11px', alignItems: 'flex-start' },
  '& .MuiOutlinedInput-input': { p: 0, minWidth: 0, lineHeight: 1.4 },
} as const;

/** Clean Classic bordered text input backed by Material UI `TextField`. */
export function LedgerTextField({
  label,
  palette: _palette,
  tabular = false,
  tall = false,
  multiline = false,
  minRows,
  maxRows,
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
  onKeyDown,
  onFocus,
  onBlur,
}: LedgerTextFieldProps) {
  const fieldSx = multiline
    ? tall
      ? TALL_MULTILINE_SX
      : REGULAR_MULTILINE_SX
    : tall
      ? TALL_FIELD_SX
      : REGULAR_FIELD_SX;

  return (
    <div className="flex w-full min-w-0 flex-col gap-1">
      {label && (
        <label
          htmlFor={id}
          className="text-[10px] font-bold uppercase tracking-[0.04em] text-saldo-muted"
        >
          {label}
        </label>
      )}
      <TextField
        id={id}
        name={name}
        type={multiline ? undefined : type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
        autoFocus={autoFocus}
        required={required}
        autoComplete={autoComplete}
        multiline={multiline}
        minRows={multiline ? minRows : undefined}
        maxRows={multiline ? maxRows : undefined}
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
        sx={fieldSx}
      />
    </div>
  );
}
