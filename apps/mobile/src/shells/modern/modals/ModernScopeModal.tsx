import { StyleSheet, Text, View } from 'react-native';
import type { EditScope } from '@saldo/core';
import type { ModernPalette } from '@saldo/design-tokens';
import { ModernButton } from '../ui/ModernButton';
import { ModernModalSheet } from '../ui/ModernModalSheet';

/** 3-button scope confirmation sheet for recurring/installment deletions in Modern Mobile. */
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
    <ModernModalSheet p={p} visible title="Aplicar exclusão" onClose={onClose}>
      <Text style={{ color: p.muted, fontSize: 13.5, lineHeight: 20 }}>
        {isInstallment
          ? 'Esta transação faz parte de um parcelamento. Deseja remover apenas esta parcela ou também as próximas?'
          : 'Esta transação faz parte de uma recorrência mensal contínua. Deseja remover apenas este mês ou encerrar a partir daqui?'}
      </Text>
      <View style={styles.actions}>
        <ModernButton p={p} label="Cancelar" compact onPress={onClose} />
        <ModernButton p={p} label="Somente esta" compact onPress={() => onSelect('onlyThis')} />
        <ModernButton p={p} label="Esta e próximas" compact danger onPress={() => onSelect('thisAndFuture')} />
      </View>
    </ModernModalSheet>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8, marginTop: 6 },
});
