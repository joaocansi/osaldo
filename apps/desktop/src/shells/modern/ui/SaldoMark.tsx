/**
 * Official Saldo Woven-S Growth SVG emblem (Matte Obsidian squircle,
 * Warm Ivory S + upward growth arrow, and Brushed Champagne-Sand vertical bar).
 */
export function SaldoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-label="Saldo">
      <defs>
        <linearGradient id="saldoBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1C222D" />
          <stop offset="100%" stopColor="#090C11" />
        </linearGradient>
        <linearGradient id="saldoSand" x1="32" y1="10" x2="32" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F2DFB6" />
          <stop offset="55%" stopColor="#C9AA78" />
          <stop offset="100%" stopColor="#8C7046" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="62" height="62" rx="15" fill="url(#saldoBg)" stroke="rgba(255,255,255,0.09)" strokeWidth="1.5" />
      <rect x="29.2" y="11" width="5.6" height="42" rx="2.8" fill="url(#saldoSand)" />
      <path
        d="M20 42.5C20 46.8 25.2 49.5 32 49.5C38.8 49.5 43.5 46.2 43.5 41.2C43.5 36.2 38.8 34 31.8 32.3C24.8 30.6 20.5 28.4 20.5 23.4C20.5 18.4 25.2 15.2 31.8 15.2C36.6 15.2 40.3 17 42.5 19.6L48 14.5"
        stroke="#ECE7DD"
        strokeWidth="5.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M41.5 14H48.8V21.3"
        stroke="#ECE7DD"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
