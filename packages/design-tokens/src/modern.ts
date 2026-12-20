/**
 * Modern editorial color, radius, and spacing tokens (Light & Dark),
 * ported directly from SaldoBrandColors in Flutter (`main`).
 */
export interface ModernPalette {
  readonly dark: boolean;
  readonly bg: string;
  readonly sidebar: string;
  readonly surface: string;
  readonly surfaceAlt: string;
  readonly border: string;
  readonly ink: string;
  readonly muted: string;
  readonly primary: string;
  readonly onPrimary: string;
  readonly heroBg: string;
  readonly heroInk: string;
  readonly green: string;
  readonly red: string;
  readonly blue: string;
  readonly amber: string;
  readonly sand: string;
}

export const modernLightPalette: ModernPalette = {
  dark: false,
  bg: '#F1F2F4',
  sidebar: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceAlt: '#F6F7F9',
  border: '#E2E5EB',
  ink: '#111318',
  muted: '#636A78',
  primary: '#111318',
  onPrimary: '#FFFFFF',
  heroBg: '#111318',
  heroInk: '#FFFFFF',
  green: '#15803D',
  red: '#C83E3B',
  blue: '#1D4ED8',
  amber: '#B45309',
  sand: '#C9AA78',
};

export const modernDarkPalette: ModernPalette = {
  dark: true,
  bg: '#0B0D11',
  sidebar: '#0F1218',
  surface: '#13161E',
  surfaceAlt: '#1A1E28',
  border: '#232834',
  ink: '#F4F5F7',
  muted: '#9097A6',
  primary: '#F4F5F7',
  onPrimary: '#0B0D11',
  heroBg: '#11151E',
  heroInk: '#F4F5F7',
  green: '#34D399',
  red: '#F87171',
  blue: '#3B82F6',
  amber: '#FBBF24',
  sand: '#C9AA78',
};

export const modernMetrics = {
  cardRadius: 16,
  buttonRadius: 12,
  inputRadius: 11,
  pillRadius: 999,
  sidebarWidth: 248,
  mobileBottomBarHeight: 68,
} as const;

/** Curated Brazilian bank & Black-tier visual themes for credit cards and bank dots. */
export interface CardVisualTheme {
  readonly id: string;
  readonly label: string;
  readonly gradient: readonly [string, string, string];
  readonly swatch: string;
  readonly chip: string;
  readonly accent?: string;
  readonly isBlackTier?: boolean;
}

export const CARD_VISUAL_THEMES: readonly CardVisualTheme[] = [
  { id: 'black', label: 'Black', gradient: ['#2B2F37', '#1D2026', '#16181D'], swatch: '#23262D', chip: '#D2D8E2', accent: '#C8CFD9', isBlackTier: true },
  { id: 'itau', label: 'Itaú', gradient: ['#EC7000', '#D85D00', '#B44600'], swatch: '#EC7000', chip: '#E6D5A9', accent: '#FFCC66' },
  { id: 'nubank', label: 'Nubank', gradient: ['#8A05BE', '#7208A8', '#520580'], swatch: '#8A05BE', chip: '#E5D4F2' },
  { id: 'inter', label: 'Inter', gradient: ['#FF7A00', '#E86600', '#C75000'], swatch: '#FF7A00', chip: '#E6D5A9' },
  { id: 'bradesco', label: 'Bradesco', gradient: ['#CC092F', '#A90726', '#7E051C'], swatch: '#CC092F', chip: '#E6D5A9' },
  { id: 'santander', label: 'Santander', gradient: ['#DC0000', '#B80000', '#8C0000'], swatch: '#EC0000', chip: '#E6D5A9' },
  { id: 'bb', label: 'Banco do Brasil', gradient: ['#0038A8', '#002B82', '#001E5E'], swatch: '#0038A8', chip: '#F9DD16', accent: '#F9DD16' },
  { id: 'caixa', label: 'Caixa', gradient: ['#0054A5', '#004080', '#002D5C'], swatch: '#0054A5', chip: '#E6D5A9', accent: '#F37021' },
  { id: 'btg', label: 'BTG Pactual', gradient: ['#0B2559', '#061942', '#051029'], swatch: '#001E62', chip: '#C6D4EA' },
  { id: 'c6', label: 'C6 Bank', gradient: ['#30343C', '#22252B', '#1A1C21'], swatch: '#262930', chip: '#D7DCE4', accent: '#F6C101' },
  { id: 'xp', label: 'XP', gradient: ['#2B2E35', '#1F2127', '#17191E'], swatch: '#FFC60A', chip: '#FFC60A', accent: '#FFC60A' },
  { id: 'mercadopago', label: 'Mercado Pago', gradient: ['#1677E6', '#0D5BB8', '#083F85'], swatch: '#3483FA', chip: '#E6D5A9', accent: '#FFE600' },
  { id: 'picpay', label: 'PicPay', gradient: ['#00A84C', '#008B3E', '#006A2F'], swatch: '#00BC54', chip: '#E6D5A9' },
  { id: 'neon', label: 'Neon', gradient: ['#0092C8', '#0072A3', '#00527A'], swatch: '#0092C8', chip: '#E6D5A9', accent: '#00FF5F' },
  { id: 'pagbank', label: 'PagBank', gradient: ['#318E28', '#24701D', '#195214'], swatch: '#42A936', chip: '#E6D5A9' },
  { id: 'saldo', label: 'Saldo', gradient: ['#1C222D', '#13171C', '#090C11'], swatch: '#1C222D', chip: '#C9AA78', accent: '#C9AA78' },
];

/** Resolves the matching bank/Black visual theme from account name or explicit cardStyle. */
export function resolveCardVisualTheme(name: string, cardStyle?: string | null): CardVisualTheme {
  const styleId = cardStyle?.trim().toLowerCase();
  if (styleId) {
    const exact = CARD_VISUAL_THEMES.find((t) => t.id === styleId);
    if (exact) return exact;
  }
  const n = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (n.includes('black') || n.includes('infinite') || n.includes('ultravioleta') || n.includes('carbon')) {
    return CARD_VISUAL_THEMES[0]!;
  }
  if (n.includes('itau')) return CARD_VISUAL_THEMES[1]!;
  if (n.includes('nubank') || n.includes('nu ')) return CARD_VISUAL_THEMES[2]!;
  if (n.includes('inter')) return CARD_VISUAL_THEMES[3]!;
  if (n.includes('bradesco')) return CARD_VISUAL_THEMES[4]!;
  if (n.includes('santander')) return CARD_VISUAL_THEMES[5]!;
  if (n.includes('brasil') || n.includes('bb')) return CARD_VISUAL_THEMES[6]!;
  if (n.includes('caixa')) return CARD_VISUAL_THEMES[7]!;
  if (n.includes('btg')) return CARD_VISUAL_THEMES[8]!;
  if (n.includes('c6')) return CARD_VISUAL_THEMES[9]!;
  if (n.includes('xp')) return CARD_VISUAL_THEMES[10]!;
  if (n.includes('mercado')) return CARD_VISUAL_THEMES[11]!;
  if (n.includes('picpay')) return CARD_VISUAL_THEMES[12]!;
  if (n.includes('neon')) return CARD_VISUAL_THEMES[13]!;
  if (n.includes('pagbank') || n.includes('pagseguro')) return CARD_VISUAL_THEMES[14]!;
  return CARD_VISUAL_THEMES[15]!;
}
