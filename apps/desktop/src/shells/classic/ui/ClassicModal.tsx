import type { ReactNode } from 'react';
import type { ClassicPalette } from '@saldo/design-tokens';

/** Sharp 3px Ledger Classic modal frame with shaded title bar and action footer. */
export function ClassicModal({
  p,
  title,
  onClose,
  footer,
  maxWidth = 480,
  children,
}: {
  p: ClassicPalette;
  title: string;
  onClose: () => void;
  footer: ReactNode;
  maxWidth?: number;
  children: ReactNode;
}) {
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.45)',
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
          background: p.bg,
          border: `1px solid ${p.border}`,
          borderRadius: 3,
          boxShadow: '0 14px 36px rgba(0,0,0,0.28)',
        }}
      >
        <div
          style={{
            height: 36,
            padding: '0 14px',
            background: p.head,
            borderBottom: `1px solid ${p.border}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: '0.04em', color: p.ink }}>
            {title.toUpperCase()}
          </span>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: p.muted, cursor: 'pointer', fontSize: 15 }}
          >
            ✕
          </button>
        </div>
        <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>{children}</div>
        <div
          style={{
            padding: '8px 14px',
            background: p.toolbar,
            borderTop: `1px solid ${p.border}`,
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 6,
          }}
        >
          {footer}
        </div>
      </div>
    </div>
  );
}
