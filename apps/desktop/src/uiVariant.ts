import type { UiShellStyle } from '@saldo/design-tokens';

export type BuildUiVariant = 'classic' | 'modern' | 'both';

const raw = (import.meta.env.VITE_SALDO_UI as string | undefined)?.toLowerCase();

/** Compile-time UI variant configured via `VITE_SALDO_UI=classic|modern|both`. */
export const BUILD_UI_VARIANT: BuildUiVariant =
  raw === 'classic' || raw === 'modern' ? raw : 'both';

export const ALLOWS_UI_SWITCH = BUILD_UI_VARIANT === 'both';

export function resolveEffectiveDesktopShell(preferred: UiShellStyle): UiShellStyle {
  if (BUILD_UI_VARIANT === 'classic') return 'classic';
  if (BUILD_UI_VARIANT === 'modern') return 'modern';
  return preferred;
}
