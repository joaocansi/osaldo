/**
 * Official Saldo Mid-Century Modern "S Modular" SVG emblem used in Desktop & Mobile headers.
 * Constructed from 4 rotationally symmetric geometric modules (2 semicircles + 2 quarter-circles)
 * split by a central ledger axis in Deep Classic Navy (#1B2D45), Warm Ivory (#F4F1EA), and
 * Muted Brass (#C5A059).
 */
export function SaldoMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" aria-hidden="true">
      <rect x="0" y="0" width="100" height="100" rx="22" fill="#1B2D45" />
      <path d="M 47.5 18 A 20 20 0 0 0 47.5 58 Z" fill="#F4F1EA" />
      <path d="M 52.5 18 H 72.5 V 38 A 20 20 0 0 1 52.5 18 Z" fill="#C5A059" />
      <path d="M 52.5 42 A 20 20 0 0 1 52.5 82 Z" fill="#F4F1EA" />
      <path d="M 47.5 82 H 27.5 V 62 A 20 20 0 0 1 47.5 82 Z" fill="#F4F1EA" />
    </svg>
  );
}
