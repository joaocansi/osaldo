import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import { Check, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { FINANCE_CATEGORIES } from '../../api/types';
import { blurActiveElement } from '../../hooks/useMobileViewport';
import type { ClassicPalette } from '../../theme/classicTokens';
import { triggerHaptic } from '../../utils/haptics';
import { CategoryIcon } from '../shared/CategoryIcon';
import { AdaptiveModal } from '../shared/AdaptiveModal';

interface MobileCategorySheetProps {
  label: string;
  value: string;
  onChange: (category: string) => void;
  palette: ClassicPalette;
}

/** Dedicated Mobile 2-column icon tile picker backed by MUI `ButtonBase` + `SwipeableDrawer`. */
export function MobileCategorySheet({ label, value, onChange, palette }: MobileCategorySheetProps) {
  const [open, setOpen] = useState(false);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: '4px', width: '100%', minWidth: 0 }}>
      <Box
        component="span"
        sx={{
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: '0.04em',
          textTransform: 'uppercase',
          color: palette.muted,
        }}
      >
        {label}
      </Box>

      <ButtonBase
        onClick={() => {
          blurActiveElement();
          setOpen(true);
        }}
        sx={{
          minHeight: 44,
          width: '100%',
          minWidth: 0,
          px: '11px',
          borderRadius: '3px',
          border: `1px solid ${palette.border}`,
          bgcolor: palette.bg,
          color: palette.ink,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 14,
          fontWeight: 600,
          touchAction: 'manipulation',
          '&:hover': { borderColor: palette.hoverBorder, bgcolor: palette.hoverSurface },
        }}
      >
        <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: '7px', minWidth: 0, overflow: 'hidden' }}>
          <CategoryIcon category={value} size={15} color={palette.muted} />
          <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {value}
          </Box>
        </Box>
        <ChevronDown size={15} color={palette.muted} style={{ flexShrink: 0 }} />
      </ButtonBase>

      <AdaptiveModal platform="mobile" open={open} title="Escolher categoria" onClose={() => setOpen(false)} palette={palette}>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '8px' }}>
          {FINANCE_CATEGORIES.map((cat) => {
            const active = cat === value;
            return (
              <ButtonBase
                key={cat}
                onClick={() => {
                  triggerHaptic('selection');
                  onChange(cat);
                  setOpen(false);
                }}
                sx={{
                  minHeight: 46,
                  px: '10px',
                  borderRadius: '4px',
                  border: `1px solid ${active ? palette.accentBg : palette.border}`,
                  bgcolor: active ? palette.accentBg : palette.toolbar,
                  color: active ? palette.accentInk : palette.ink,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '6px',
                  fontSize: 13,
                  fontWeight: 600,
                  minWidth: 0,
                  touchAction: 'manipulation',
                  '&:hover': {
                    bgcolor: active ? palette.hoverAccentBg : palette.hoverSurface,
                  },
                }}
              >
                <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: '7px', minWidth: 0, overflow: 'hidden' }}>
                  <CategoryIcon
                    category={cat}
                    size={15}
                    color={active ? palette.accentInk : palette.muted}
                  />
                  <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {cat}
                  </Box>
                </Box>
                {active && <Check size={14} style={{ flexShrink: 0 }} />}
              </ButtonBase>
            );
          })}
        </Box>
      </AdaptiveModal>
    </Box>
  );
}
