import type { EditScope } from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { ClassicModal } from '../ui/ClassicModal';
import { LedgerButton } from '../ui/LedgerButton';

/** Sharp 3-button scope confirmation modal for recurring/installment deletions. */
export function ClassicScopeModal({
  p,
  isInstallment,
  onSelect,
  onClose,
}: {
  p: ClassicPalette;
  isInstallment: boolean;
  onSelect: (scope: EditScope) => void;
  onClose: () => void;
}) {
  return (
    <ClassicModal
      p={p}
      title="Aplicar exclusão"
      maxWidth={440}
      onClose={onClose}
      footer={
        <>
          <LedgerButton p={p} label="Cancelar" onClick={onClose} />
          <LedgerButton p={p} label="Somente esta" onClick={() => onSelect('onlyThis')} />
          <LedgerButton p={p} label="Esta e as próximas" danger onClick={() => onSelect('thisAndFuture')} />
        </>
      }
    >
      <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5, color: p.ink }}>
        {isInstallment
          ? 'Esta transação faz parte de um parcelamento. Onde deseja aplicar a exclusão?'
          : 'Esta transação faz parte de uma recorrência mensal contínua. Deseja remover apenas este mês ou encerrar a partir daqui?'}
      </p>
    </ClassicModal>
  );
}
