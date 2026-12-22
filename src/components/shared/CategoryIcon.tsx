import {
  BookOpen,
  Briefcase,
  Car,
  HeartPulse,
  Home,
  Repeat,
  ShoppingBag,
  Smile,
  Tag,
  Utensils,
} from 'lucide-react';

interface CategoryIconProps {
  category: string;
  size?: number;
  color?: string;
}

/** Neutral Lucide vector icon for each canonical spending/income category. */
export function CategoryIcon({ category, size = 14, color = 'currentColor' }: CategoryIconProps) {
  switch (category) {
    case 'Alimentação':
      return <Utensils size={size} color={color} strokeWidth={1.9} />;
    case 'Moradia':
      return <Home size={size} color={color} strokeWidth={1.9} />;
    case 'Transporte':
      return <Car size={size} color={color} strokeWidth={1.9} />;
    case 'Lazer':
      return <Smile size={size} color={color} strokeWidth={1.9} />;
    case 'Saúde':
      return <HeartPulse size={size} color={color} strokeWidth={1.9} />;
    case 'Educação':
      return <BookOpen size={size} color={color} strokeWidth={1.9} />;
    case 'Assinaturas':
      return <Repeat size={size} color={color} strokeWidth={1.9} />;
    case 'Compras':
      return <ShoppingBag size={size} color={color} strokeWidth={1.9} />;
    case 'Salário':
      return <Briefcase size={size} color={color} strokeWidth={1.9} />;
    default:
      return <Tag size={size} color={color} strokeWidth={1.9} />;
  }
}
