import ButtonBase from '@mui/material/ButtonBase';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListSubheader from '@mui/material/ListSubheader';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import { Check, ChevronDown } from 'lucide-react';
import { memo, useMemo, useState, type ReactNode } from 'react';
import type { AccountKind } from '../../api/types';
import { blurActiveElement } from '../../hooks/useMobileViewport';
import type { PlatformKind } from '../../hooks/usePlatform';
import type { ClassicPalette } from '../../theme/classicTokens';
import { triggerHaptic } from '../../utils/haptics';
import { AdaptiveModal } from './AdaptiveModal';
import { CategoryIcon } from './CategoryIcon';
import { MethodIcon } from './MethodIcon';

export interface SelectOption {
  value: string;
  label: string;
  group?: string;
  subtitle?: string;
  badge?: string;
  accountKind?: AccountKind;
  categoryIcon?: string;
}

export interface AdaptiveSelectProps {
  platform: PlatformKind;
  label: string;
  sheetTitle?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  palette: ClassicPalette;
  placeholder?: string;
  disabled?: boolean;
}

// Stable top-level icon component so MUI Select never unmounts/remounts the chevron SVG on re-render.
function SelectChevronIcon(iconProps: { className?: string }) {
  return (
    <ChevronDown
      size={14}
      color="var(--saldo-muted)"
      style={{
        position: 'absolute',
        right: 9,
        pointerEvents: 'none',
        transition: 'transform 140ms ease',
        transform: iconProps.className?.includes('MuiSelect-iconOpen')
          ? 'rotate(180deg)'
          : 'rotate(0deg)',
      }}
    />
  );
}

const DESKTOP_SELECT_SX = {
  height: 36,
  fontSize: 12.5,
  fontWeight: 500,
  '& .MuiSelect-select': {
    display: 'flex',
    alignItems: 'center',
    py: '6px',
    pl: '10px',
    pr: '28px !important',
    minHeight: 'unset !important',
  },
} as const;

const DESKTOP_MENU_PROPS = {
  slotProps: {
    paper: {
      sx: {
        maxHeight: 280,
      },
    },
  },
} as const;

const DESKTOP_MENU_ITEM_SX = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '8px',
  borderBottom: '1px solid var(--saldo-grid)',
  '&:last-of-type': { borderBottom: 'none' },
} as const;

const SUBHEADER_DESKTOP_SX = { px: '10px' } as const;
const SUBHEADER_MOBILE_SX = { px: '14px', py: 0 } as const;
const MOBILE_LIST_SX = { mx: '-12px', my: '-12px' } as const;
const MOBILE_ROW_SX = {
  minHeight: 50,
  px: '14px',
  py: '10px',
  borderBottom: '1px solid var(--saldo-grid)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '10px',
  bgcolor: 'var(--saldo-bg)',
  '&.Mui-selected': { bgcolor: 'var(--saldo-blue-bg)' },
  '&.Mui-selected:hover': { bgcolor: 'var(--saldo-hover-row)' },
  '&:hover': { bgcolor: 'var(--saldo-hover-row)' },
} as const;

const MOBILE_TRIGGER_SX = {
  minHeight: 44,
  width: '100%',
  minWidth: 0,
  px: '11px',
  borderRadius: '3px',
  border: '1px solid var(--saldo-border)',
  bgcolor: 'var(--saldo-bg)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '6px',
  fontSize: 14,
  fontWeight: 600,
  textAlign: 'left',
  touchAction: 'manipulation',
  '&:hover:not(:disabled)': {
    borderColor: 'var(--saldo-hover-border)',
    bgcolor: 'var(--saldo-hover-surface)',
  },
} as const;

/**
 * Unified grouped Select/Picker powered by Material UI:
 * - Desktop: MUI `Select` + `ListSubheader` + `MenuItem` (native keyboard arrows,
 *   type-ahead, Esc, Tab, and auto-flip portaled Menu).
 * - Mobile: Crisp 38px trigger opening a stacked MUI `SwipeableDrawer` with grouped
 *   `ListSubheader` (`CONTAS` vs `CARTÕES DE CRÉDITO`) and `ListItemButton` rows.
 */
export const AdaptiveSelect = memo(function AdaptiveSelect({
  platform,
  label,
  sheetTitle,
  value,
  options,
  onChange,
  palette,
  placeholder = 'Selecionar...',
  disabled = false,
}: AdaptiveSelectProps) {
  const [open, setOpen] = useState(false);
  const selected = useMemo(() => options.find((o) => o.value === value), [options, value]);
  const groups = useMemo(
    () => Array.from(new Set(options.map((o) => o.group ?? ''))),
    [options],
  );

  const menuItems = useMemo(() => {
    if (platform === 'mobile') return null;
    const items: ReactNode[] = [];
    for (const grp of groups) {
      if (grp) {
        items.push(
          <ListSubheader key={`grp_${grp}`} disableSticky sx={SUBHEADER_DESKTOP_SX}>
            {grp}
          </ListSubheader>,
        );
      }
      for (const opt of options) {
        if ((opt.group ?? '') !== grp) continue;
        const active = opt.value === value;
        items.push(
          <MenuItem key={opt.value} value={opt.value} sx={DESKTOP_MENU_ITEM_SX}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
              {opt.accountKind && <MethodIcon kind={opt.accountKind} size={13} color={palette.muted} />}
              {opt.categoryIcon && <CategoryIcon category={opt.categoryIcon} size={13} color={palette.muted} />}
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {opt.label}
              </span>
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
              {opt.subtitle && (
                <span className="tabular" style={{ fontSize: 11, color: palette.muted }}>
                  {opt.subtitle}
                </span>
              )}
              {active && <Check size={13} color={palette.blue} />}
            </span>
          </MenuItem>,
        );
      }
    }
    return items;
  }, [platform, groups, options, value, palette.muted, palette.blue]);

  if (platform === 'mobile') {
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

        <ButtonBase
          disabled={disabled}
          onClick={() => {
            if (disabled) return;
            blurActiveElement();
            setOpen(true);
          }}
          sx={MOBILE_TRIGGER_SX}
          style={{
            color: selected ? palette.ink : palette.muted,
            opacity: disabled ? 0.55 : 1,
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              minWidth: 0,
              overflow: 'hidden',
              flex: 1,
            }}
          >
            {selected?.accountKind && (
              <MethodIcon kind={selected.accountKind} size={15} color={palette.accentFg} />
            )}
            {selected?.categoryIcon && (
              <CategoryIcon category={selected.categoryIcon} size={15} color={palette.muted} />
            )}
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {selected?.label ?? placeholder}
            </span>
            {selected?.badge && (
              <span
                style={{
                  fontSize: 9,
                  fontWeight: 700,
                  padding: '1.5px 5px',
                  borderRadius: 2,
                  background: palette.head,
                  border: `1px solid ${palette.border}`,
                  color: palette.muted,
                  flexShrink: 0,
                }}
              >
                {selected.badge}
              </span>
            )}
          </span>
          <ChevronDown size={15} color={palette.muted} style={{ flexShrink: 0 }} />
        </ButtonBase>

        <AdaptiveModal
          open={open}
          platform="mobile"
          title={sheetTitle ?? label.replace(/\s*\*$/, '')}
          onClose={() => setOpen(false)}
          palette={palette}
        >
          <List disablePadding sx={MOBILE_LIST_SX}>
            {groups.map((grp) => (
              <div key={grp || '__default'}>
                {grp && (
                  <ListSubheader disableSticky sx={SUBHEADER_MOBILE_SX}>
                    {grp}
                  </ListSubheader>
                )}
                {options
                  .filter((o) => (o.group ?? '') === grp)
                  .map((opt) => {
                    const active = opt.value === value;
                    return (
                      <ListItemButton
                        key={opt.value}
                        selected={active}
                        onClick={() => {
                          triggerHaptic('selection');
                          onChange(opt.value);
                          setOpen(false);
                        }}
                        sx={MOBILE_ROW_SX}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                          {opt.accountKind && (
                            <span
                              style={{
                                width: 30,
                                height: 30,
                                borderRadius: 4,
                                background: active ? palette.accentBg : palette.toolbar,
                                border: `1px solid ${active ? palette.accentBg : palette.grid}`,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                              }}
                            >
                              <MethodIcon
                                kind={opt.accountKind}
                                size={15}
                                color={active ? palette.accentInk : palette.accentFg}
                              />
                            </span>
                          )}
                          {opt.categoryIcon && (
                            <CategoryIcon category={opt.categoryIcon} size={15} color={palette.muted} />
                          )}
                          <span style={{ display: 'flex', flexDirection: 'column', gap: 1, minWidth: 0 }}>
                            <span
                              style={{
                                fontSize: 13,
                                fontWeight: 700,
                                color: palette.ink,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {opt.label}
                            </span>
                            {opt.subtitle && (
                              <span className="tabular" style={{ fontSize: 11, color: palette.muted }}>
                                {opt.subtitle}
                              </span>
                            )}
                          </span>
                        </span>
                        {active && <Check size={17} color={palette.accentFg} style={{ flexShrink: 0 }} />}
                      </ListItemButton>
                    );
                  })}
              </div>
            ))}
          </List>
        </AdaptiveModal>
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

      <Select
        size="small"
        fullWidth
        displayEmpty
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(String(e.target.value))}
        IconComponent={SelectChevronIcon}
        renderValue={(val) => {
          const item = options.find((o) => o.value === val);
          if (!item) {
            return <span style={{ color: palette.muted }}>{placeholder}</span>;
          }
          return (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, minWidth: 0, overflow: 'hidden' }}>
              {item.accountKind && <MethodIcon kind={item.accountKind} size={14} color={palette.muted} />}
              {item.categoryIcon && <CategoryIcon category={item.categoryIcon} size={14} color={palette.muted} />}
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {item.label}
              </span>
              {item.badge && (
                <span
                  style={{
                    fontSize: 9,
                    fontWeight: 700,
                    padding: '1px 5px',
                    borderRadius: 2,
                    background: palette.head,
                    border: `1px solid ${palette.border}`,
                    color: palette.muted,
                    flexShrink: 0,
                  }}
                >
                  {item.badge}
                </span>
              )}
            </span>
          );
        }}
        MenuProps={DESKTOP_MENU_PROPS}
        sx={DESKTOP_SELECT_SX}
      >
        {menuItems}
      </Select>
    </div>
  );
});
