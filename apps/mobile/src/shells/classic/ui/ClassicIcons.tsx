import {
  Briefcase,
  Car,
  CircleDot,
  CreditCard,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  PiggyBank,
  Repeat,
  ShoppingBag,
  Smartphone,
  TrendingUp,
  Utensils,
  Wallet,
} from 'lucide-react-native';
import type { AccountKind } from '@saldo/core';

/** Neutral vector category icon for Ledger Classic Mobile. */
export function ClassicCategoryIcon({
  category,
  size = 14,
  color,
}: {
  category: string;
  size?: number;
  color: string;
}) {
  switch (category) {
    case 'Alimentação':
      return <Utensils size={size} color={color} />;
    case 'Moradia':
      return <Home size={size} color={color} />;
    case 'Transporte':
      return <Car size={size} color={color} />;
    case 'Lazer':
      return <Film size={size} color={color} />;
    case 'Saúde':
      return <HeartPulse size={size} color={color} />;
    case 'Educação':
      return <GraduationCap size={size} color={color} />;
    case 'Assinaturas':
      return <Repeat size={size} color={color} />;
    case 'Compras':
      return <ShoppingBag size={size} color={color} />;
    case 'Salário':
      return <Briefcase size={size} color={color} />;
    default:
      return <CircleDot size={size} color={color} />;
  }
}

/** Neutral vector icon for cash account categories and credit cards in Ledger Classic Mobile. */
export function ClassicAccountKindIcon({
  kind,
  size = 14,
  color,
}: {
  kind: AccountKind | string;
  size?: number;
  color: string;
}) {
  switch (kind) {
    case 'card':
      return <CreditCard size={size} color={color} />;
    case 'digital':
      return <Smartphone size={size} color={color} />;
    case 'savings':
      return <PiggyBank size={size} color={color} />;
    case 'investment':
      return <TrendingUp size={size} color={color} />;
    case 'cash':
      return <Wallet size={size} color={color} />;
    case 'benefit':
      return <Gift size={size} color={color} />;
    default:
      return <Landmark size={size} color={color} />;
  }
}
