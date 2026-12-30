/**
 * Classic Ledger color palette tokens (Light & Calm Matte Dark).
 * Matches `00 — Foundations & Components` in Figma and exports CSS variables
 * for hover, active, focus-visible, and subtle transitions.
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
  readonly greenBorder: string;
  readonly red: string;
  readonly redBg: string;
  readonly redBorder: string;
  readonly blue: string;
  readonly blueBg: string;
  readonly blueBorder: string;
  readonly amber: string;
  readonly amberBg: string;
  readonly amberBorder: string;
  readonly accentBg: string;
  readonly accentInk: string;
  readonly accentFg: string;
  readonly dangerBg: string;
  readonly dangerInk: string;
  readonly hoverSurface: string;
  readonly hoverRow: string;
  readonly hoverAccentBg: string;
  readonly hoverBorder: string;
  readonly focusRing: string;
  readonly focusRingSoft: string;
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
  greenBorder: '#047857',
  red: '#B91C1C',
  redBg: '#FEF2F2',
  redBorder: '#B91C1C',
  blue: '#1D4ED8',
  blueBg: '#EFF6FF',
  blueBorder: '#1D4ED8',
  amber: '#B45309',
  amberBg: '#FFFBEB',
  amberBorder: '#B45309',
  accentBg: '#1E3A5F',
  accentInk: '#FFFFFF',
  accentFg: '#1E3A5F',
  dangerBg: '#B91C1C',
  dangerInk: '#FFFFFF',
  hoverSurface: '#E5ECF4',
  hoverRow: '#EDF3FA',
  hoverAccentBg: '#274B7A',
  hoverBorder: '#8D9BB0',
  focusRing: '#2563EB',
  focusRingSoft: 'rgba(37, 99, 235, 0.22)',
};

/**
 * Low-stimulation matte graphite dark theme.
 * Avoids glaring white buttons, pitch-black contrast spikes, and neon/glowing accents.
 */
export const classicDark: ClassicPalette = {
  dark: true,
  canvas: '#12151B',
  chrome: '#171B22',
  toolbar: '#1A1F28',
  head: '#1E242E',
  subHead: '#1A2029',
  bg: '#151920',
  rowEven: '#151920',
  rowOdd: '#191E27',
  border: '#2C3340',
  grid: '#222834',
  ink: '#D5DBE5',
  muted: '#8B95A5',
  green: '#6FA88C',
  greenBg: '#1A2924',
  greenBorder: '#2D4F40',
  red: '#C97A7A',
  redBg: '#2B1D20',
  redBorder: '#573136',
  blue: '#7FA3CC',
  blueBg: '#1B2636',
  blueBorder: '#2E4563',
  amber: '#C7A26B',
  amberBg: '#2A241B',
  amberBorder: '#54452C',
  accentBg: '#2E4766',
  accentInk: '#E6ECF5',
  accentFg: '#84A3C7',
  dangerBg: '#6B2F34',
  dangerInk: '#F0DFDF',
  hoverSurface: '#222936',
  hoverRow: '#1D2430',
  hoverAccentBg: '#38557A',
  hoverBorder: '#414C5E',
  focusRing: '#6B8FB8',
  focusRingSoft: 'rgba(107, 143, 184, 0.25)',
};

export function getClassicPalette(mode: 'light' | 'dark'): ClassicPalette {
  return mode === 'dark' ? classicDark : classicLight;
}

/** Applies the active Classic palette to `:root` CSS custom properties. */
export function applyPaletteCssVars(palette: ClassicPalette): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement.style;
  root.setProperty('--saldo-canvas', palette.canvas);
  root.setProperty('--saldo-chrome', palette.chrome);
  root.setProperty('--saldo-toolbar', palette.toolbar);
  root.setProperty('--saldo-head', palette.head);
  root.setProperty('--saldo-sub-head', palette.subHead);
  root.setProperty('--saldo-bg', palette.bg);
  root.setProperty('--saldo-row-even', palette.rowEven);
  root.setProperty('--saldo-row-odd', palette.rowOdd);
  root.setProperty('--saldo-border', palette.border);
  root.setProperty('--saldo-grid', palette.grid);
  root.setProperty('--saldo-ink', palette.ink);
  root.setProperty('--saldo-muted', palette.muted);
  root.setProperty('--saldo-green', palette.green);
  root.setProperty('--saldo-green-bg', palette.greenBg);
  root.setProperty('--saldo-green-border', palette.greenBorder);
  root.setProperty('--saldo-red', palette.red);
  root.setProperty('--saldo-red-bg', palette.redBg);
  root.setProperty('--saldo-red-border', palette.redBorder);
  root.setProperty('--saldo-blue', palette.blue);
  root.setProperty('--saldo-blue-bg', palette.blueBg);
  root.setProperty('--saldo-blue-border', palette.blueBorder);
  root.setProperty('--saldo-amber', palette.amber);
  root.setProperty('--saldo-amber-bg', palette.amberBg);
  root.setProperty('--saldo-amber-border', palette.amberBorder);
  root.setProperty('--saldo-accent-bg', palette.accentBg);
  root.setProperty('--saldo-accent-ink', palette.accentInk);
  root.setProperty('--saldo-accent-fg', palette.accentFg);
  root.setProperty('--saldo-danger-bg', palette.dangerBg);
  root.setProperty('--saldo-danger-ink', palette.dangerInk);
  root.setProperty('--saldo-hover-surface', palette.hoverSurface);
  root.setProperty('--saldo-hover-row', palette.hoverRow);
  root.setProperty('--saldo-hover-accent-bg', palette.hoverAccentBg);
  root.setProperty('--saldo-hover-border', palette.hoverBorder);
  root.setProperty('--saldo-focus-ring', palette.focusRing);
  root.setProperty('--saldo-focus-ring-soft', palette.focusRingSoft);
  document.documentElement.dataset.theme = palette.dark ? 'dark' : 'light';
  document.documentElement.style.colorScheme = palette.dark ? 'dark' : 'light';
}
