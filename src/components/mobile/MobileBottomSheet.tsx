import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import type { ClassicPalette } from '../../theme/classicTokens';

interface MobileBottomSheetProps {
  open: boolean;
  title: string;
  onClose: () => void;
  palette: ClassicPalette;
  children: ReactNode;
  footer?: ReactNode;
  fullHeight?: boolean;
}

/**
 * Android/iOS slide-up Bottom Sheet primitive with top drag handle,
 * safe-area bottom inset, and sticky footer CTA.
 */
export function MobileBottomSheet({
  open,
  title,
  onClose,
  palette,
  children,
  footer,
  fullHeight = false,
}: MobileBottomSheetProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 70,
        background: 'rgba(9, 13, 22, 0.62)',
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 480,
          maxHeight: fullHeight ? '92vh' : '82vh',
          display: 'flex',
          flexDirection: 'column',
          background: palette.bg,
          borderTopLeftRadius: 14,
          borderTopRightRadius: 14,
          borderTop: `1px solid ${palette.border}`,
          overflow: 'hidden',
        }}
      >
        {/* Drag handle */}
        <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 8, paddingBottom: 4 }}>
          <span
            style={{
              width: 38,
              height: 4,
              borderRadius: 2,
              background: palette.border,
            }}
          />
        </div>

        {/* Sheet Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 14px 10px',
            borderBottom: `1px solid ${palette.border}`,
          }}
        >
          <span style={{ fontSize: 12.5, fontWeight: 700, letterSpacing: '0.03em', color: palette.ink }}>
            {title.toUpperCase()}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            style={{
              width: 32,
              height: 32,
              border: 'none',
              background: 'transparent',
              color: palette.muted,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Sheet Body */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: 14,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          {children}
        </div>

        {footer && (
          <div
            className="safe-bottom"
            style={{
              padding: '10px 14px',
              background: palette.chrome,
              borderTop: `1px solid ${palette.border}`,
              display: 'flex',
              gap: 8,
            }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
