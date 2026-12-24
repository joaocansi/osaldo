import type { ClassicPalette } from '../../theme/classicTokens';

interface SaldoSplashScreenProps {
  palette: ClassicPalette;
}

/**
 * Mid-Century Modern architectural loading screen powered by Saldo's 4-module "S Modular" mark.
 * Left and right ledger columns counter-glide gently into equilibrium while the Muted Brass
 * keystone breathes and a hairline balance rule glides underneath (100% GPU CSS transforms).
 */
export function SaldoSplashScreen({ palette }: SaldoSplashScreenProps) {
  return (
    <div
      role="status"
      aria-label="Carregando Saldo"
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 16,
        background: palette.canvas,
        color: palette.ink,
      }}
    >
      <div className="saldo-splash-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
        <svg
          width={68}
          height={68}
          viewBox="0 0 100 100"
          fill="none"
          aria-hidden="true"
          style={{
            borderRadius: 15,
            boxShadow: palette.dark
              ? '0 8px 24px rgba(0, 0, 0, 0.42)'
              : '0 8px 22px rgba(27, 45, 69, 0.16)',
          }}
        >
          <rect x="0" y="0" width="100" height="100" rx="22" fill="#1B2D45" />
          <g className="saldo-splash-col-left">
            <path d="M 47.5 18 A 20 20 0 0 0 47.5 58 Z" fill="#F4F1EA" />
            <path d="M 47.5 82 H 27.5 V 62 A 20 20 0 0 1 47.5 82 Z" fill="#F4F1EA" />
          </g>
          <g className="saldo-splash-col-right">
            <path className="saldo-splash-brass" d="M 52.5 18 H 72.5 V 38 A 20 20 0 0 1 52.5 18 Z" fill="#C5A059" />
            <path d="M 52.5 42 A 20 20 0 0 1 52.5 82 Z" fill="#F4F1EA" />
          </g>
        </svg>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
          <span
            style={{
              fontSize: 19,
              fontWeight: 700,
              letterSpacing: '-0.02em',
              color: palette.ink,
              lineHeight: 1.1,
            }}
          >
            Saldo
          </span>
          <span
            style={{
              fontSize: 9.5,
              fontWeight: 700,
              letterSpacing: '0.18em',
              color: palette.muted,
              textTransform: 'uppercase',
            }}
          >
            GESTÃO FINANCEIRA
          </span>
        </div>

        <div
          style={{
            width: 112,
            height: 2,
            borderRadius: 2,
            background: palette.border,
            overflow: 'hidden',
            position: 'relative',
            marginTop: 2,
          }}
        >
          <div className="saldo-splash-bar" />
        </div>
      </div>
    </div>
  );
}
