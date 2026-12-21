import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ModernPalette } from '@saldo/design-tokens';
import { ModernModalSheet } from '../ui/ModernModalSheet';

/** Quick Action Sheet opened by tapping the central `+` button on the Modern Mobile bottom bar. */
export function ModernQuickActionSheet({
  p,
  onClose,
  onNewExpense,
  onNewIncome,
  onTransfer,
  onNewAccount,
  onNewCard,
  onOpenAssistant,
}: {
  p: ModernPalette;
  onClose: () => void;
  onNewExpense: () => void;
  onNewIncome: () => void;
  onTransfer: () => void;
  onNewAccount: () => void;
  onNewCard: () => void;
  onOpenAssistant: () => void;
}) {
  const items: Array<[string, string, () => void]> = [
    ['Nova despesa', 'Registrar compra em conta ou cartão', onNewExpense],
    ['Nova receita', 'Registrar salário, PIX ou entrada', onNewIncome],
    ['Transferência', 'Mover saldo entre suas contas', onTransfer],
    ['Nova conta', 'Conta corrente, carteira, poupança ou benefícios', onNewAccount],
    ['Novo cartão de crédito', 'Com limite, fechamento e vencimento', onNewCard],
    ['Assistente / Comando por voz', 'Segure o botão + para falar diretamente', onOpenAssistant],
  ];

  return (
    <ModernModalSheet p={p} visible title="Registrar" onClose={onClose}>
      <View style={{ gap: 8 }}>
        {items.map(([title, sub, fn]) => (
          <Pressable
            key={title}
            onPress={() => {
              onClose();
              fn();
            }}
            style={[styles.item, { backgroundColor: p.surfaceAlt, borderColor: p.border }]}
          >
            <Text style={{ fontSize: 14, fontWeight: '700', color: p.ink }}>{title}</Text>
            <Text style={{ fontSize: 12, color: p.muted, marginTop: 2 }}>{sub}</Text>
          </Pressable>
        ))}
      </View>
    </ModernModalSheet>
  );
}

const styles = StyleSheet.create({
  item: { padding: 14, borderRadius: 14, borderWidth: 1 },
});
