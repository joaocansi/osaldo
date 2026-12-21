/**
 * Build-time UI flavor lock for `@saldo/mobile`.
 * Mirrors `@saldo/desktop`'s flavor split so separate Classic and Modern APKs
 * can be built while keeping `both` available during development.
 */
export type MobileBuildVariant = 'classic' | 'modern' | 'both';

const envVariant =
  typeof process !== 'undefined' && process.env?.SALDO_MOBILE_UI
    ? process.env.SALDO_MOBILE_UI
    : 'both';

export const MOBILE_UI_VARIANT: MobileBuildVariant =
  envVariant === 'classic' || envVariant === 'modern' ? envVariant : 'both';

export const ALLOWS_MOBILE_UI_SWITCH = MOBILE_UI_VARIANT === 'both';
