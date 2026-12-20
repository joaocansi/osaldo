/**
 * Ledger Classic color, radius, and sizing tokens (Light & Dark).
 * Mirrors `00 — Design Tokens & Components` in Figma.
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
  readonly red: string;
  readonly blue: string;
  readonly amber: string;
  readonly accentBg: string;
  readonly accentInk: string;
}

export const classicLightPalette: ClassicPalette = {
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
  red: '#B91C1C',
  blue: '#1D4ED8',
  amber: '#B45309',
  accentBg: '#1E3A5F',
  accentInk: '#FFFFFF',
};

export const classicDarkPalette: ClassicPalette = {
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
  red: '#F87171',
  blue: '#60A5FA',
  amber: '#FBBF24',
  accentBg: '#F4F5F7',
  accentInk: '#0C0F14',
};

export const classicMetrics = {
  radius: 3,
  menuBarHeight: 36,
  toolbarControlHeight: 30,
  inputHeight: 34,
  statusBarHeight: 26,
  dockBreakpointPx: 1260,
} as const;
