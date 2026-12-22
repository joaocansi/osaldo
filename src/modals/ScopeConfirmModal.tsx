import type { EditScope } from '../api/types';
import { DesktopModal } from '../components/desktop/DesktopModal';
import { MobileBottomSheet } from '../components/mobile/MobileBottomSheet';
import { LedgerButton } from '../components/shared/LedgerButton';
import type { PlatformKind } from '../hooks/usePlatform';
import type { ClassicPalette } from '../theme/classicTokens';

interface ScopeConfirmModalProps {
  open: boolean;
  platform: PlatformKind;
  palette: ClassicPalette;
  actionLabel: string;
  itemName: string;
  onSelect: (scope: EditScope) => void;
  onClose: () => void;
}

/** Prompts `OnlyThis` vs `ThisAndFuture` when editing or deleting recurring/installment entries. */
export function ScopeConfirmModal({
  open,
  platform,
  palette,
  actionLabel,
  itemName,
  onSelect,
  onClose,
}: ScopeConfirmModalProps) {
  const isMobile = platform === 'mobile';
  const body = (
    <>
      <p style={{ margin: 0, fontSize: 13, color: palette.ink }}>
        <strong>{itemName}</strong> faz parte de uma série recorrente ou parcelada. Como deseja aplicar esta ação?
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <LedgerButton palette={palette} fullWidth onClick={() => onSelect('onlyThis')}>
          {actionLabel} apenas este mês
        </LedgerButton>
        <LedgerButton palette={palette} variant="danger" fullWidth onClick={() => onSelect('thisAndFuture')}>
          {actionLabel} este e todos os próximos
        </LedgerButton>
      </div>
    </>
  );

  return isMobile ? (
    <MobileBottomSheet open={open} title="Aplicar alteração" onClose={onClose} palette={palette}>
      {body}
    </MobileBottomSheet>
  ) : (
    <DesktopModal open={open} title="Aplicar alteração" onClose={onClose} palette={palette} width={400}>
      {body}
    </DesktopModal>
  );
}
