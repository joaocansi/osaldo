import { DesktopDatePicker } from '@mui/x-date-pickers/DesktopDatePicker';
import { MobileDatePicker } from '@mui/x-date-pickers/MobileDatePicker';
import dayjs, { type Dayjs } from 'dayjs';
import { ChevronDown } from 'lucide-react';
import { memo, useCallback, useMemo } from 'react';
import type { ClassicPalette } from '../../theme/classicTokens';

interface MonthYearPickerProps {
  /** Selected month in `YYYY-MM` format. */
  value: string;
  onChange: (monthKey: string) => void;
  palette: ClassicPalette;
  /** Compact mobile mode opens a touch-friendly calendar dialog instead of a desktop popper. */
  compact?: boolean;
  /** Dialog header title shown on mobile. */
  title?: string;
}

function parseMonthKey(mk: string): Dayjs | null {
  if (!mk) return null;
  const parsed = dayjs(`${mk}-01`);
  return parsed.isValid() ? parsed : null;
}

function SmallChevron() {
  return <ChevronDown size={13} />;
}

const MONTH_VIEWS = ['year', 'month'] as const;
const MONTH_SLOTS = { openPickerIcon: SmallChevron } as const;

const MOBILE_MONTH_SLOT_PROPS = {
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
    actions: ['cancel', 'accept'] as ('cancel' | 'accept')[],
  },
  textField: {
    size: 'small' as const,
    fullWidth: true,
    className: 'tabular',
    sx: {
      '& .MuiPickersOutlinedInput-root, & .MuiOutlinedInput-root': {
        height: 34,
        fontSize: 12,
        fontWeight: 600,
        borderRadius: '3px',
        textTransform: 'capitalize',
      },
    },
  },
} as const;

const DESKTOP_MONTH_SLOT_PROPS = {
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
  openPickerButton: {
    size: 'small' as const,
    sx: { color: 'var(--saldo-muted)', p: '2px' },
  },
  textField: {
    size: 'small' as const,
    fullWidth: true,
    className: 'tabular',
    sx: {
      '& .MuiPickersOutlinedInput-root, & .MuiOutlinedInput-root': {
        height: 26,
        fontSize: 11.5,
        fontWeight: 600,
        borderRadius: '3px',
        textTransform: 'capitalize',
        px: '6px',
      },
    },
  },
} as const;

/**
 * Interactive month/year picker backed by `@mui/x-date-pickers` (`views={['year', 'month']}`).
 */
export const MonthYearPicker = memo(function MonthYearPicker({
  value,
  onChange,
  compact = false,
}: MonthYearPickerProps) {
  const dayjsValue = useMemo(() => parseMonthKey(value), [value]);

  const handleChange = useCallback(
    (next: Dayjs | null) => {
      if (next && next.isValid()) {
        onChange(next.format('YYYY-MM'));
      }
    },
    [onChange],
  );

  if (compact) {
    return (
      <div style={{ flex: 1, minWidth: 0 }}>
        <MobileDatePicker
          value={dayjsValue}
          onChange={handleChange}
          views={MONTH_VIEWS}
          openTo="month"
          format="MMM YYYY"
          closeOnSelect
          slots={MONTH_SLOTS}
          slotProps={MOBILE_MONTH_SLOT_PROPS}
        />
      </div>
    );
  }

  return (
    <div style={{ width: 126, flexShrink: 0 }}>
      <DesktopDatePicker
        value={dayjsValue}
        onChange={handleChange}
        views={MONTH_VIEWS}
        openTo="month"
        format="MMM YYYY"
        closeOnSelect
        slots={MONTH_SLOTS}
        slotProps={DESKTOP_MONTH_SLOT_PROPS}
      />
    </div>
  );
});
