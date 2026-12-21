import type { EditScope } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import { ModernButton } from '../ui/ModernButton';
import { ModernModalFrame } from '../ui/ModernModalFrame';

/** 3-button scope confirmation modal for recurring/installment deletions in Modern Desktop. */
export function ModernScopeModal({
  p,
  isInstallment,
  onSelect,
  onClose,
}: {
  p: ModernPalette;
  isInstallment: boolean;
  onSelect: (scope: EditScope) => void;
  onClose: () => void;
}) {
  return (
    <ModernModalFrame p={p} title="Aplicar exclusão" maxWidth={450} onClose={onClose}>
      <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: p.muted }}>
        {isInstallment
          ? 'Esta transação faz parte de um parcelamento. Deseja remover apenas esta parcela ou também as próximas?'
          : 'Esta transação faz parte de uma recorrência mensal contínua. Deseja remover apenas este mês ou encerrar a partir daqui?'}
      </p>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
        <ModernButton p={p} label="Cancelar" compact onClick={onClose} />
        <ModernButton p={p} label="Somente esta" compact onClick={() => onSelect('onlyThis')} />
        <ModernButton p={p} label="Esta e as próximas" compact danger onClick={() => onSelect('thisAndFuture')} />
      </div>
    </ModernModalFrame>
  );
}
