/**
 * Modern editorial color, radius, and spacing tokens (Light & Dark).
 * Mirrors `00 — Design Tokens & Components` in Figma.
 */
export interface ModernPalette {
  readonly dark: boolean;
  readonly bg: string;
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
}

export const modernLightPalette: ModernPalette = {
  dark: false,
  bg: '#F4F5F7',
  surface: '#FFFFFF',
  surfaceAlt: '#F8FAFC',
  border: '#E5E7EB',
  ink: '#0F172A',
  muted: '#64748B',
  primary: '#0F172A',
  onPrimary: '#FFFFFF',
  heroBg: '#0E1116',
  heroInk: '#FFFFFF',
  green: '#15803D',
  red: '#DC2626',
  blue: '#2563EB',
  amber: '#D97706',
};

export const modernDarkPalette: ModernPalette = {
  dark: true,
  bg: '#090B0F',
  surface: '#11151C',
  surfaceAlt: '#161B24',
  border: '#222A38',
  ink: '#F8FAFC',
  muted: '#94A3B8',
  primary: '#F8FAFC',
  onPrimary: '#0B0E14',
  heroBg: '#141923',
  heroInk: '#F8FAFC',
  green: '#34D399',
  red: '#F87171',
  blue: '#60A5FA',
  amber: '#FBBF24',
};

export const modernMetrics = {
  cardRadius: 14,
  buttonRadius: 10,
  inputRadius: 10,
  pillRadius: 999,
  sidebarWidth: 236,
  mobileBottomBarHeight: 68,
} as const;
