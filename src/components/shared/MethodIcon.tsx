import {
  CreditCard,
  Landmark,
  PiggyBank,
  Smartphone,
  Ticket,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import type { AccountKind } from '../../api/types';

interface MethodIconProps {
  kind?: AccountKind;
  size?: number;
  color?: string;
}

/**
 * Neutral left-side type emblem distinguishing Cash Accounts vs Credit Cards
 * across the `Razão` ("MEIO" column), `Plano de Contas`, and grouped Pickers.
 */
export function MethodIcon({ kind = 'account', size = 14, color = 'currentColor' }: MethodIconProps) {
  switch (kind) {
    case 'card':
      return <CreditCard size={size} color={color} strokeWidth={1.9} aria-label="Cartão" />;
    case 'digital':
      return <Smartphone size={size} color={color} strokeWidth={1.9} aria-label="Conta digital" />;
    case 'savings':
      return <PiggyBank size={size} color={color} strokeWidth={1.9} aria-label="Poupança" />;
    case 'investment':
      return <TrendingUp size={size} color={color} strokeWidth={1.9} aria-label="Investimentos" />;
    case 'cash':
      return <Wallet size={size} color={color} strokeWidth={1.9} aria-label="Carteira" />;
    case 'benefit':
      return <Ticket size={size} color={color} strokeWidth={1.9} aria-label="Benefícios" />;
    default:
      return <Landmark size={size} color={color} strokeWidth={1.9} aria-label="Conta" />;
  }
}
