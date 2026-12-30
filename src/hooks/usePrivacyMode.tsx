import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { formatBrl, formatPlainNumber } from '../api/types';

const PRIVACY_STORAGE_KEY = 'saldo.privacyMode';

interface PrivacyModeContextValue {
  /** Whether monetary values are currently masked across screens. */
  hidden: boolean;
  toggle: () => void;
  /** Formats BRL currency or returns `R$ •••••` when privacy mode is active. */
  maskBrl: (cents: number, signed?: boolean) => string;
  /** Formats plain numeric BRL value or returns `•••••` when privacy mode is active. */
  maskPlain: (cents: number) => string;
  /** Compact BRL representation for dense summary strips (e.g. `+9,5k` or `•••`). */
  maskCompact: (cents: number, signed?: boolean) => string;
}

function readInitialPrivacy(): boolean {
  try {
    return localStorage.getItem(PRIVACY_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function formatCompactValue(cents: number, signed = false): string {
  const absReais = Math.abs(cents) / 100;
  const sign = cents < 0 ? '-' : signed && cents > 0 ? '+' : '';
  if (absReais >= 1_000_000) {
    return `${sign}${(absReais / 1_000_000).toFixed(1).replace('.', ',')}M`;
  }
  if (absReais >= 1_000) {
    return `${sign}${(absReais / 1_000).toFixed(1).replace('.', ',')}k`;
  }
  return `${sign}${Math.round(absReais)}`;
}

const PrivacyModeContext = createContext<PrivacyModeContextValue>({
  hidden: false,
  toggle: () => {},
  maskBrl: formatBrl,
  maskPlain: formatPlainNumber,
  maskCompact: formatCompactValue,
});

/**
 * Global Privacy Mode provider persisting the user's preference in `localStorage`.
 * Masks monetary values across mobile ledger, accounts, cards, fixed, and analytics views.
 */
export function PrivacyModeProvider({ children }: { children: ReactNode }) {
  const [hidden, setHidden] = useState<boolean>(readInitialPrivacy);

  const toggle = useCallback(() => {
    setHidden((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(PRIVACY_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage restrictions.
      }
      return next;
    });
  }, []);

  const value = useMemo<PrivacyModeContextValue>(
    () => ({
      hidden,
      toggle,
      maskBrl: (cents: number, signed = false) =>
        hidden ? 'R$ •••••' : formatBrl(cents, signed),
      maskPlain: (cents: number) => (hidden ? '•••••' : formatPlainNumber(cents)),
      maskCompact: (cents: number, signed = false) =>
        hidden ? '•••' : formatCompactValue(cents, signed),
    }),
    [hidden, toggle],
  );

  return <PrivacyModeContext.Provider value={value}>{children}</PrivacyModeContext.Provider>;
}

export function usePrivacyMode(): PrivacyModeContextValue {
  return useContext(PrivacyModeContext);
}
