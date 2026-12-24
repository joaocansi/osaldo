import { ArrowLeftRight, Mic, PenLine } from 'lucide-react';
import { memo } from 'react';
import { useModalPresence } from '../../hooks/useModalPresence';
import type { ClassicPalette } from '../../theme/classicTokens';
import { AdaptiveModal } from '../shared/AdaptiveModal';

interface MobileQuickActionSheetProps {
  open: boolean;
  onClose: () => void;
  onManualEntry: () => void;
  onVoiceEntry: () => void;
  onTransfer: () => void;
  palette: ClassicPalette;
}

/**
 * Center `+` quick action sheet on Mobile offering:
 * 1. Lançamento manual
 * 2. Lançamento por voz (Microfone)
 * 3. Transferência entre contas
 */
export const MobileQuickActionSheet = memo(function MobileQuickActionSheet({
  open,
  onClose,
  onManualEntry,
  onVoiceEntry,
  onTransfer,
  palette,
}: MobileQuickActionSheetProps) {
  const present = useModalPresence(open);
  if (!present) return null;
  const row = (
    title: string,
    subtitle: string,
    Icon: typeof PenLine,
    onClick: () => void,
    highlight = false,
  ) => (
    <button
      type="button"
      onClick={() => {
        onClose();
        onClick();
      }}
      style={{
        width: '100%',
        minHeight: 62,
        padding: '10px 12px',
        borderRadius: 4,
        border: `1px solid ${highlight ? palette.accentBg : palette.border}`,
        background: highlight ? palette.accentBg : palette.bg,
        color: highlight ? palette.accentInk : palette.ink,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        textAlign: 'left',
        cursor: 'pointer',
      }}
    >
      <span
        style={{
          width: 38,
          height: 38,
          borderRadius: 4,
          background: highlight ? 'rgba(255,255,255,0.14)' : palette.toolbar,
          border: highlight ? 'none' : `1px solid ${palette.grid}`,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <Icon size={18} color={highlight ? palette.accentInk : palette.accentFg} />
      </span>
      <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span style={{ fontSize: 14, fontWeight: 700 }}>{title}</span>
        <span style={{ fontSize: 11.5, opacity: highlight ? 0.85 : 0.72 }}>{subtitle}</span>
      </span>
    </button>
  );

  return (
    <AdaptiveModal platform="mobile" open={open} title="Novo registro" onClose={onClose} palette={palette}>
      {row(
        'Falar lançamento (Microfone)',
        'Ex.: "Gastei 85 reais no almoço no Itaú Black"',
        Mic,
        onVoiceEntry,
        true,
      )}
      {row(
        'Lançamento manual',
        'Despesa ou receita com categoria, conta e repetição',
        PenLine,
        onManualEntry,
      )}
      {row(
        'Transferir entre contas',
        'Movimentar saldo entre duas contas bancárias',
        ArrowLeftRight,
        onTransfer,
      )}
    </AdaptiveModal>
  );
});
