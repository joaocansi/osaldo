import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { memo, useCallback, useEffect, useState, type RefObject } from 'react';
import { focusSiblingField, getFocusableFormFields } from '../../hooks/useFormNavigation';
import { blurActiveElement, isEditableField, useKeyboardOpen } from '../../hooks/useMobileViewport';
import type { ClassicPalette } from '../../theme/classicTokens';
import { triggerHaptic } from '../../utils/haptics';

interface MobileKeyboardAccessoryProps {
  /** Container (form / modal paper) whose editable fields are traversed. */
  containerRef: RefObject<HTMLElement | null>;
  palette: ClassicPalette;
  /** Optional label for the dismiss/confirm action on the right (defaults to `Concluir`). */
  doneLabel?: string;
}

interface FieldNavState {
  visible: boolean;
  index: number;
  total: number;
}

const HIDDEN_STATE: FieldNavState = { visible: false, index: -1, total: 0 };

/**
 * Compact Classic Ledger keyboard accessory toolbar (`↑` `↓` `Concluir`) rendered above
 * the mobile soft keyboard inside multi-field forms. Solves WebView keyboards (especially
 * numeric pads on iOS and some Android IMEs) that omit a dedicated `Next` action key.
 */
export const MobileKeyboardAccessory = memo(function MobileKeyboardAccessory({
  containerRef,
  palette,
  doneLabel = 'Concluir',
}: MobileKeyboardAccessoryProps) {
  const keyboardOpen = useKeyboardOpen();
  const [nav, setNav] = useState<FieldNavState>(HIDDEN_STATE);

  const syncState = useCallback(() => {
    const container = containerRef.current;
    const active = document.activeElement;
    if (!container || !isEditableField(active) || !container.contains(active)) {
      setNav(HIDDEN_STATE);
      return;
    }
    const fields = getFocusableFormFields(container);
    const idx = fields.indexOf(active);
    if (idx < 0) {
      setNav(HIDDEN_STATE);
      return;
    }
    setNav({
      visible: true,
      index: idx,
      total: fields.length,
    });
  }, [containerRef]);

  useEffect(() => {
    syncState();
    const handleFocusChange = () => {
      window.requestAnimationFrame(syncState);
    };
    document.addEventListener('focusin', handleFocusChange, true);
    document.addEventListener('focusout', handleFocusChange, true);
    return () => {
      document.removeEventListener('focusin', handleFocusChange, true);
      document.removeEventListener('focusout', handleFocusChange, true);
    };
  }, [syncState, keyboardOpen]);

  if (!keyboardOpen || !nav.visible) return null;

  const hasPrev = nav.index > 0;
  const hasNext = nav.index >= 0 && nav.index < nav.total - 1;

  const preventFocusLoss = (e: React.PointerEvent | React.MouseEvent) => {
    e.preventDefault();
  };

  const handleStep = (dir: -1 | 1) => {
    triggerHaptic('selection');
    focusSiblingField(document.activeElement, dir, containerRef.current);
    window.requestAnimationFrame(syncState);
  };

  const handleDone = () => {
    triggerHaptic('light');
    blurActiveElement();
  };

  return (
    <div
      role="toolbar"
      aria-label="Navegação entre campos"
      style={{
        height: 38,
        padding: '0 10px',
        background: palette.head,
        borderTop: `1px solid ${palette.border}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        flexShrink: 0,
      }}
    >
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        {nav.total > 1 && (
          <>
            <button
              type="button"
              aria-label="Campo anterior"
              disabled={!hasPrev}
              onMouseDown={preventFocusLoss}
              onClick={() => handleStep(-1)}
              style={{
                width: 34,
                height: 30,
                borderRadius: 3,
                border: `1px solid ${palette.border}`,
                background: palette.bg,
                color: hasPrev ? palette.ink : palette.muted,
                opacity: hasPrev ? 1 : 0.42,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: hasPrev ? 'pointer' : 'default',
              }}
            >
              <ChevronUp size={16} />
            </button>
            <button
              type="button"
              aria-label="Próximo campo"
              disabled={!hasNext}
              onMouseDown={preventFocusLoss}
              onClick={() => handleStep(1)}
              style={{
                width: 34,
                height: 30,
                borderRadius: 3,
                border: `1px solid ${palette.border}`,
                background: palette.bg,
                color: hasNext ? palette.ink : palette.muted,
                opacity: hasNext ? 1 : 0.42,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: hasNext ? 'pointer' : 'default',
              }}
            >
              <ChevronDown size={16} />
            </button>
            <span
              className="tabular"
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: palette.muted,
                marginLeft: 4,
              }}
            >
              {nav.index + 1}/{nav.total}
            </span>
          </>
        )}
      </div>

      <button
        type="button"
        onMouseDown={preventFocusLoss}
        onClick={handleDone}
        style={{
          height: 30,
          padding: '0 10px',
          borderRadius: 3,
          border: `1px solid ${palette.accentBg}`,
          background: palette.accentBg,
          color: palette.accentInk,
          fontSize: 12,
          fontWeight: 700,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          cursor: 'pointer',
        }}
      >
        <Check size={13} /> {doneLabel}
      </button>
    </div>
  );
});
