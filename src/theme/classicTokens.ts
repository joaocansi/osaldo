/**
 * Classic Ledger color palette tokens (Light & Dark).
 * Matches `00 — Foundations & Components` in Figma.
 */
export interface ClassicPalette {
  readonly dark: boolean;
  readonly canvas: string;
  readonly chrome: string;
  readonly toolbar: string;
  readonly head: string;
  readonly subHead: string;
  readonly bg: string;
  readonly rowEven: string;
  readonly rowOdd: string;
  readonly border: string;
  readonly grid: string;
  readonly ink: string;
  readonly muted: string;
  readonly green: string;
  readonly greenBg: string;
  readonly red: string;
  readonly redBg: string;
  readonly blue: string;
  readonly blueBg: string;
  readonly amber: string;
  readonly amberBg: string;
  readonly accentBg: string;
  readonly accentInk: string;
}

export const classicLight: ClassicPalette = {
  dark: false,
  canvas: '#EAEFF4',
  chrome: '#E8EDF3',
  toolbar: '#F5F7FA',
  head: '#EEF2F6',
  subHead: '#F1F4F8',
  bg: '#FFFFFF',
  rowEven: '#FFFFFF',
  rowOdd: '#F9FAFB',
  border: '#BFC7D2',
  grid: '#E5E7EB',
  ink: '#111827',
  muted: '#4B5563',
  green: '#047857',
  greenBg: '#ECFDF5',
  red: '#B91C1C',
  redBg: '#FEF2F2',
  blue: '#1D4ED8',
  blueBg: '#EFF6FF',
  amber: '#B45309',
  amberBg: '#FFFBEB',
  accentBg: '#1E3A5F',
  accentInk: '#FFFFFF',
};

export const classicDark: ClassicPalette = {
  dark: true,
  canvas: '#0B0E14',
  chrome: '#10151F',
  toolbar: '#131822',
  head: '#141A24',
  subHead: '#121722',
  bg: '#0B0E14',
  rowEven: '#0C1017',
  rowOdd: '#10141D',
  border: '#273042',
  grid: '#1B2230',
  ink: '#E8ECF4',
  muted: '#929CAE',
  green: '#34D399',
  greenBg: '#064E3B',
  red: '#F87171',
  redBg: '#450A0A',
  blue: '#60A5FA',
  blueBg: '#172554',
  amber: '#FBBF24',
  amberBg: '#451A03',
  accentBg: '#F4F5F7',
  accentInk: '#0C0F14',
};

export function getClassicPalette(mode: 'light' | 'dark'): ClassicPalette {
  return mode === 'dark' ? classicDark : classicLight;
}
