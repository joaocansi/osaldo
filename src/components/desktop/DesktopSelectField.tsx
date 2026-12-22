import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { AccountKind } from '../../api/types';
import type { ClassicPalette } from '../../theme/classicTokens';
import { CategoryIcon } from '../shared/CategoryIcon';
import { MethodIcon } from '../shared/MethodIcon';

export interface SelectOption {
  value: string;
  label: string;
  group?: string;
  subtitle?: string;
  badge?: string;
  accountKind?: AccountKind;
  categoryIcon?: string;
}

interface DesktopSelectFieldProps {
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  palette: ClassicPalette;
  placeholder?: string;
}

/**
 * Desktop Classic grouped dropdown popover supporting left-side Account/Card
 * type icons (`MethodIcon`) or Category icons (`CategoryIcon`).
 */
export function DesktopSelectField({
  label,
  value,
  options,
  onChange,
  palette,
  placeholder = 'Selecionar...',
}: DesktopSelectFieldProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  const groups = Array.from(new Set(options.map((o) => o.group ?? '')));

  return (
    <div ref={rootRef} style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 4, width: '100%' }}>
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
        onClick={() => setOpen((v) => !v)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: 36,
          padding: '0 10px',
          borderRadius: 3,
          border: `1px solid ${open ? palette.accentBg : palette.border}`,
          background: palette.bg,
          color: selected ? palette.ink : palette.muted,
          fontSize: 12.5,
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, overflow: 'hidden' }}>
          {selected?.accountKind && <MethodIcon kind={selected.accountKind} size={14} color={palette.muted} />}
          {selected?.categoryIcon && <CategoryIcon category={selected.categoryIcon} size={14} color={palette.muted} />}
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {selected?.label ?? placeholder}
          </span>
          {selected?.badge && (
            <span
              style={{
                fontSize: 9,
                fontWeight: 700,
                padding: '1px 5px',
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
        <ChevronDown size={14} color={palette.muted} />
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            right: 0,
            zIndex: 80,
            maxHeight: 240,
            overflowY: 'auto',
            background: palette.bg,
            border: `1px solid ${palette.border}`,
            borderRadius: 3,
            boxShadow: '0 10px 28px rgba(0,0,0,0.18)',
          }}
        >
          {groups.map((grp) => (
            <div key={grp || '__default'}>
              {grp && (
                <div
                  style={{
                    padding: '5px 10px',
                    fontSize: 9.5,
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
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        padding: '8px 10px',
                        border: 'none',
                        borderBottom: `1px solid ${palette.grid}`,
                        background: active ? palette.blueBg : palette.bg,
                        color: palette.ink,
                        fontSize: 12.5,
                        fontWeight: active ? 700 : 500,
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        {opt.accountKind && <MethodIcon kind={opt.accountKind} size={14} color={palette.muted} />}
                        {opt.categoryIcon && <CategoryIcon category={opt.categoryIcon} size={14} color={palette.muted} />}
                        <span>{opt.label}</span>
                      </span>
                      {opt.subtitle && (
                        <span className="mono" style={{ fontSize: 11, color: palette.muted }}>
                          {opt.subtitle}
                        </span>
                      )}
                    </button>
                  );
                })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
