import { Check, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { FINANCE_CATEGORIES } from '../../api/types';
import type { ClassicPalette } from '../../theme/classicTokens';
import { CategoryIcon } from '../shared/CategoryIcon';
import { MobileBottomSheet } from './MobileBottomSheet';

interface MobileCategorySheetProps {
  label: string;
  value: string;
  onChange: (category: string) => void;
  palette: ClassicPalette;
}

/** Dedicated Mobile 2-column icon tile picker for spending/income categories. */
export function MobileCategorySheet({ label, value, onChange, palette }: MobileCategorySheetProps) {
  const [open, setOpen] = useState(false);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, width: '100%' }}>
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

      <button
        type="button"
        onClick={() => setOpen(true)}
        style={{
          minHeight: 46,
          padding: '0 12px',
          borderRadius: 4,
          border: `1px solid ${palette.border}`,
          background: palette.bg,
          color: palette.ink,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: 'pointer',
          fontSize: 13.5,
          fontWeight: 600,
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <CategoryIcon category={value} size={16} color={palette.muted} />
          {value}
        </span>
        <ChevronDown size={16} color={palette.muted} />
      </button>

      <MobileBottomSheet open={open} title="Escolher categoria" onClose={() => setOpen(false)} palette={palette}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {FINANCE_CATEGORIES.map((cat) => {
            const active = cat === value;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  onChange(cat);
                  setOpen(false);
                }}
                style={{
                  minHeight: 50,
                  padding: '0 12px',
                  borderRadius: 4,
                  border: `1px solid ${active ? palette.accentBg : palette.border}`,
                  background: active ? palette.accentBg : palette.toolbar,
                  color: active ? palette.accentInk : palette.ink,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <CategoryIcon
                    category={cat}
                    size={16}
                    color={active ? palette.accentInk : palette.muted}
                  />
                  {cat}
                </span>
                {active && <Check size={14} />}
              </button>
            );
          })}
        </div>
      </MobileBottomSheet>
    </div>
  );
}
