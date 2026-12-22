import { X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import type { ClassicPalette } from '../../theme/classicTokens';

interface DesktopModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  palette: ClassicPalette;
  width?: number;
  children: ReactNode;
  footer?: ReactNode;
}

/** Crisp keyboard-friendly Desktop Classic dialog (`Esc` closes). */
export function DesktopModal({
  open,
  title,
  onClose,
  palette,
  width = 500,
  children,
  footer,
}: DesktopModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        background: 'rgba(10, 15, 25, 0.56)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: width,
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          background: palette.bg,
          border: `1px solid ${palette.border}`,
          borderRadius: 4,
          boxShadow: '0 20px 50px rgba(0,0,0,0.28)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 14px',
            background: palette.chrome,
            borderBottom: `1px solid ${palette.border}`,
          }}
        >
          <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.04em', color: palette.ink }}>
            {title.toUpperCase()}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            style={{
              background: 'transparent',
              border: 'none',
              color: palette.muted,
              cursor: 'pointer',
              display: 'inline-flex',
              padding: 4,
            }}
          >
            <X size={16} />
          </button>
        </div>

        <div style={{ padding: 16, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
          {children}
        </div>

        {footer && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: 8,
              padding: '10px 14px',
              background: palette.toolbar,
              borderTop: `1px solid ${palette.border}`,
            }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
