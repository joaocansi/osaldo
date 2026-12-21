import { Text } from 'react-native';
import type { EditScope } from '@saldo/core';
import type { ClassicPalette } from '@saldo/design-tokens';
import { ClassicButton } from '../ui/ClassicButton';
import { ClassicModalSheet } from '../ui/ClassicModalSheet';

/** 3-button scope confirmation modal for recurring/installment deletions in Classic Mobile. */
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
    <ClassicModalSheet
      p={p}
      visible
      title="Aplicar exclusão"
      onClose={onClose}
      footer={
        <>
          <ClassicButton p={p} label="Cancelar" compact onPress={onClose} />
          <ClassicButton p={p} label="Somente esta" compact onPress={() => onSelect('onlyThis')} />
          <ClassicButton p={p} label="Esta e próximas" compact danger onPress={() => onSelect('thisAndFuture')} />
        </>
      }
    >
      <Text style={{ color: p.ink, fontSize: 13, lineHeight: 19 }}>
        {isInstallment
          ? 'Esta transação faz parte de um parcelamento. Onde deseja aplicar a exclusão?'
          : 'Esta transação faz parte de uma recorrência mensal contínua. Deseja remover apenas este mês ou encerrar a partir daqui?'}
      </Text>
    </ClassicModalSheet>
  );
}
