import Button from '@mui/material/Button';
import { DesktopDatePicker } from '@mui/x-date-pickers/DesktopDatePicker';
import { MobileDatePicker } from '@mui/x-date-pickers/MobileDatePicker';
import dayjs, { type Dayjs } from 'dayjs';
import { Calendar } from 'lucide-react';
import { memo, useCallback, useMemo } from 'react';
import { todayIso } from '../../api/types';
import { blurActiveElement } from '../../hooks/useMobileViewport';
import type { PlatformKind } from '../../hooks/usePlatform';
import type { ClassicPalette } from '../../theme/classicTokens';
import { triggerHaptic } from '../../utils/haptics';

export interface AdaptiveDateFieldProps {
  platform: PlatformKind;
  label: string;
  /** ISO `YYYY-MM-DD` date string. */
  value: string;
  onChange: (isoDate: string) => void;
  palette: ClassicPalette;
}

function yesterdayIso(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function parseIsoDayjs(iso: string): Dayjs | null {
  if (!iso) return null;
  const parsed = dayjs(iso);
  return parsed.isValid() ? parsed : null;
}

function CalendarGlyph() {
  return <Calendar size={14} />;
}

const PICKER_SLOTS = { openPickerIcon: CalendarGlyph } as const;

const QUICK_CHIP_SX = {
  height: 44,
  px: '11px',
  minWidth: 0,
  fontSize: 12.5,
  fontWeight: 700,
  flexShrink: 0,
} as const;

const MOBILE_SLOT_PROPS = {
  dialog: {
    sx: { zIndex: 1450 },
  },
  mobilePaper: {
    sx: {
      bgcolor: 'var(--saldo-bg)',
      backgroundImage: 'none',
      border: '1px solid var(--saldo-border)',
      borderRadius: '6px',
    },
  },
  actionBar: {
    actions: ['today', 'cancel', 'accept'] as ('today' | 'cancel' | 'accept')[],
  },
  textField: {
    size: 'small' as const,
    fullWidth: true,
    className: 'tabular',
    sx: {
      '& .MuiPickersOutlinedInput-root, & .MuiOutlinedInput-root': {
        height: 44,
        fontSize: 13.5,
        fontWeight: 600,
        borderRadius: '3px',
      },
    },
  },
} as const;

const DESKTOP_SLOT_PROPS = {
  popper: {
    sx: { zIndex: 1450 },
  },
  desktopPaper: {
    sx: {
      bgcolor: 'var(--saldo-bg)',
      backgroundImage: 'none',
      border: '1px solid var(--saldo-border)',
      borderRadius: '4px',
    },
  },
  actionBar: {
    actions: ['today'] as ('today')[],
  },
  openPickerButton: {
    size: 'small' as const,
    sx: { color: 'var(--saldo-muted)', p: '4px' },
  },
  textField: {
    size: 'small' as const,
    fullWidth: true,
    className: 'tabular',
    sx: {
      '& .MuiPickersOutlinedInput-root, & .MuiOutlinedInput-root': {
        height: 36,
        fontSize: 12.5,
        fontWeight: 500,
        borderRadius: '3px',
      },
    },
  },
} as const;

/**
 * Unified Classic Ledger date field powered by `@mui/x-date-pickers` + `dayjs` (`pt-BR`).
 * Memoizes `Dayjs` value and uses static module-level `slotProps` so typing in sibling
 * form fields never causes `DesktopDatePicker` / `MobileDatePicker` to re-parse or regenerate styles.
 */
export const AdaptiveDateField = memo(function AdaptiveDateField({
  platform,
  label,
  value,
  onChange,
  palette,
}: AdaptiveDateFieldProps) {
  const dayjsValue = useMemo(() => parseIsoDayjs(value), [value]);

  const handlePickerChange = useCallback(
    (next: Dayjs | null) => {
      if (next && next.isValid()) {
        onChange(next.format('YYYY-MM-DD'));
      }
    },
    [onChange],
  );

  if (platform === 'mobile') {
    const today = todayIso();
    const yesterday = yesterdayIso();

    const quickChip = (text: string, targetIso: string) => {
      const active = value === targetIso;
      return (
        <Button
          type="button"
          size="small"
          disableElevation
          variant={active ? 'contained' : 'outlined'}
          color={active ? 'primary' : 'inherit'}
          onClick={() => {
            blurActiveElement();
            triggerHaptic('selection');
            onChange(targetIso);
          }}
          sx={QUICK_CHIP_SX}
        >
          {text}
        </Button>
      );
    };

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, width: '100%', minWidth: 0 }}>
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

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%', minWidth: 0 }}>
          {quickChip('Hoje', today)}
          {quickChip('Ontem', yesterday)}
          <div style={{ flex: 1, minWidth: 0 }}>
            <MobileDatePicker
              value={dayjsValue}
              onChange={handlePickerChange}
              onOpen={blurActiveElement}
              format="DD/MM/YY"
              closeOnSelect
              slots={PICKER_SLOTS}
              slotProps={MOBILE_SLOT_PROPS}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, width: '100%', minWidth: 0 }}>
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

      <DesktopDatePicker
        value={dayjsValue}
        onChange={handlePickerChange}
        format="DD/MM/YYYY"
        slots={PICKER_SLOTS}
        slotProps={DESKTOP_SLOT_PROPS}
      />
    </div>
  );
});
