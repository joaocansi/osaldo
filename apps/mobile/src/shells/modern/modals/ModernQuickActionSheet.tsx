import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ArrowLeftRight,
  CreditCard,
  Landmark,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react-native';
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
  const items: Array<{ title: string; sub: string; color: string; Icon: typeof TrendingDown; fn: () => void }> = [
    { title: 'Nova despesa', sub: 'Registrar compra em conta ou cartão', color: p.red, Icon: TrendingDown, fn: onNewExpense },
    { title: 'Nova receita', sub: 'Registrar salário, PIX ou entrada', color: p.green, Icon: TrendingUp, fn: onNewIncome },
    { title: 'Transferência', sub: 'Mover saldo entre suas contas', color: p.blue, Icon: ArrowLeftRight, fn: onTransfer },
    { title: 'Nova conta', sub: 'Conta corrente, carteira, poupança ou benefícios', color: p.ink, Icon: Landmark, fn: onNewAccount },
    { title: 'Novo cartão de crédito', sub: 'Com limite, fechamento e vencimento', color: p.ink, Icon: CreditCard, fn: onNewCard },
    { title: 'Assistente / Comando por voz', sub: 'Segure o botão + para falar diretamente', color: p.blue, Icon: Sparkles, fn: onOpenAssistant },
  ];

  return (
    <ModernModalSheet p={p} visible title="Registrar" onClose={onClose}>
      <View style={{ gap: 8 }}>
        {items.map(({ title, sub, color, Icon, fn }) => (
          <Pressable
            key={title}
            onPress={() => {
              onClose();
              fn();
            }}
            style={[styles.item, { backgroundColor: p.surfaceAlt, borderColor: p.border }]}
          >
            <View style={[styles.iconBox, { backgroundColor: p.surface, borderColor: p.border }]}>
              <Icon size={18} color={color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: p.ink }}>{title}</Text>
              <Text style={{ fontSize: 12, color: p.muted, marginTop: 2 }}>{sub}</Text>
            </View>
          </Pressable>
        ))}
      </View>
    </ModernModalSheet>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13, borderRadius: 14, borderWidth: 1 },
  iconBox: { width: 38, height: 38, borderRadius: 11, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
