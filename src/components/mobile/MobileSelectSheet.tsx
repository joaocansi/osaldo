import { Check, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import type { ClassicPalette } from '../../theme/classicTokens';
import type { SelectOption } from '../desktop/DesktopSelectField';
import { MethodIcon } from '../shared/MethodIcon';
import { MobileBottomSheet } from './MobileBottomSheet';

interface MobileSelectSheetProps {
  label: string;
  sheetTitle: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  palette: ClassicPalette;
  placeholder?: string;
}

/**
 * Mobile-ergonomic grouped picker: renders a 48dp touch trigger that opens
 * a full bottom sheet separating `CONTAS` vs `CARTÕES DE CRÉDITO` with icons & badges.
 */
export function MobileSelectSheet({
  label,
  sheetTitle,
  value,
  options,
  onChange,
  palette,
  placeholder = 'Selecionar...',
}: MobileSelectSheetProps) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);
  const groups = Array.from(new Set(options.map((o) => o.group ?? '')));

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
          color: selected ? palette.ink : palette.muted,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          cursor: 'pointer',
          fontSize: 13.5,
          fontWeight: 600,
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, overflow: 'hidden' }}>
          {selected?.accountKind && <MethodIcon kind={selected.accountKind} size={16} color={palette.accentBg} />}
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {selected?.label ?? placeholder}
          </span>
          {selected?.badge && (
            <span
              style={{
                fontSize: 9.5,
                fontWeight: 700,
                padding: '2px 6px',
                borderRadius: 2,
                background: palette.head,
                border: `1px solid ${palette.border}`,
                color: palette.muted,
              }}
            >
              {selected.badge}
            </span>
          )}
        </span>
        <ChevronDown size={16} color={palette.muted} />
      </button>

      <MobileBottomSheet open={open} title={sheetTitle} onClose={() => setOpen(false)} palette={palette}>
        <div style={{ margin: -14 }}>
          {groups.map((grp) => (
            <div key={grp || '__default'}>
              {grp && (
                <div
                  style={{
                    padding: '7px 14px',
                    fontSize: 10,
                    fontWeight: 700,
                    letterSpacing: '0.04em',
                    color: palette.muted,
                    background: palette.head,
                    borderBottom: `1px solid ${palette.grid}`,
                  }}
                >
                  {grp}
                </div>
              )}
              {options
                .filter((o) => (o.group ?? '') === grp)
                .map((opt) => {
                  const active = opt.value === value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      style={{
                        width: '100%',
                        minHeight: 54,
                        padding: '10px 14px',
                        border: 'none',
                        borderBottom: `1px solid ${palette.grid}`,
                        background: active ? palette.blueBg : palette.bg,
                        color: palette.ink,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                        {opt.accountKind && (
                          <span
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: 4,
                              background: active ? palette.accentBg : palette.toolbar,
                              border: `1px solid ${active ? palette.accentBg : palette.grid}`,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <MethodIcon
                              kind={opt.accountKind}
                              size={16}
                              color={active ? palette.accentInk : palette.accentBg}
                            />
                          </span>
                        )}
                        <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                          <span style={{ fontSize: 13.5, fontWeight: 700 }}>{opt.label}</span>
                          {opt.subtitle && (
                            <span className="mono" style={{ fontSize: 11, color: palette.muted }}>
                              {opt.subtitle}
                            </span>
                          )}
                        </span>
                      </span>
                      {active && <Check size={18} color={palette.accentBg} />}
                    </button>
                  );
                })}
            </div>
          ))}
        </div>
      </MobileBottomSheet>
    </div>
  );
}
