import type { CSSProperties, ReactNode } from 'react';
import { X } from 'lucide-react';
import type { ModernPalette } from '@saldo/design-tokens';

/** Shared field styling for Modern inputs and selects. */
export function modernFieldStyle(p: ModernPalette): CSSProperties {
  return {
    height: 40,
    padding: '0 12px',
    borderRadius: 11,
    background: p.surfaceAlt,
    color: p.ink,
    border: `1px solid ${p.border}`,
    fontSize: 13.5,
    width: '100%',
    boxSizing: 'border-box',
  };
}

/** Shared backdrop + Matte surface modal frame for Modern Desktop dialogs. */
export function ModernModalFrame({
  p,
  title,
  onClose,
  maxWidth = 520,
  children,
}: {
  p: ModernPalette;
  title: string;
  onClose: () => void;
  maxWidth?: number;
  children: ReactNode;
}) {
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.58)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth,
          maxHeight: '90vh',
          overflow: 'visible',
          background: p.surface,
          border: `1px solid ${p.border}`,
          borderRadius: 18,
          padding: 22,
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          boxShadow: '0 24px 64px rgba(0,0,0,0.45)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong style={{ fontSize: 17, fontWeight: 800, color: p.ink }}>{title}</strong>
          <button
            type="button"
            onClick={onClose}
            style={{
              width: 32,
              height: 32,
              borderRadius: 10,
              background: p.surfaceAlt,
              border: 'none',
              color: p.muted,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
