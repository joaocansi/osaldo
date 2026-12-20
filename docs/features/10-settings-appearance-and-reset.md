# 10 — Settings, Appearance & Factory Reset

## 1. Overview
Centralized configuration for Light/Dark theme, independent Desktop & Mobile UI shell selection (`Classic` vs `Modern` when built with `SALDO_UI=both`), local display name, AI provider & voice capture preferences, encrypted Drive sync, and destructive factory reset.

## 2. Business Rules (`@saldo/core`)
- **Theme Mode:** Light / Dark toggle persisted locally and synced via `preferences`.
- **Appearance Settings (`AppearanceSettings`):**
  - `desktopUiStyle`: `'classic'` | `'modern'` (default `'classic'`).
  - `mobileUiStyle`: `'classic'` | `'modern'` (default `'classic'`).
  - When built with single-shell build flag (`SALDO_UI=classic` or `SALDO_UI=modern`), the UI shell switcher is hidden and locked to the compiled variant.
- **Quick Entry & Voice Preferences (`AISettings`):**
  - `quickEntryMode`: `'manual'` | `'ai'`.
  - `longPressSwitchesQuickEntry`: boolean.
  - `voiceEnabled`: boolean.
- **Factory Reset (`FactoryResetService`):**
  - Requires explicit destructive confirmation dialog (`danger: true`).
  - Wipes all local accounts, transactions, budgets, recurrences, AI conversations, audit logs, and stored secrets.
  - Generates a fresh `sync.reset_id` marker so if Drive sync is active, the reset propagates cleanly without resurrecting wiped data.

## 3. Data & Hooks
- **Table:** `preferences` + `SecretStoreAdapter`.
- **Hooks:**
  - `useSettings()` → `{ displayName, theme, appearance, ai, hasAIKey, aiStatus, saveDisplayName, toggleTheme, saveAppearance, saveAI, removeAIKey, testAIConnection, factoryReset }`

## 4. UI Specifications (All 4 Targets)
| Target | Experience |
| --- | --- |
| **Desktop Classic** | `Configurações` tab: 2-column responsive panel grid (`>= 1000px` side-by-side, `< 1000px` stacked) with `APARÊNCIA & INTERFACE`, `PERFIL LOCAL`, `SINCRONIZAÇÃO CRIPTOGRAFADA (GOOGLE DRIVE)`, `PROVEDOR DE CONSULTAS / IA` (all inputs using sharp `34px` `LedgerTextField` with static top labels), and `ZONA DE PERIGO`. |
| **Desktop Modern** | `Configurações` tab: clean sectioned cards for Appearance, Profile, AI Provider, Voice/Quick Entry, Google Drive Sync, and Danger Zone. |
| **Mobile Classic** | Compact grouped utilitarian settings sections with sharp `34px` inputs and toggle buttons. |
| **Mobile Modern** | Modern grouped settings list with theme/shell toggles, AI & voice settings, Drive sync card, and factory reset confirmation sheet. |

## 5. Figma Reference
- Pages `01–04`: `Settings / Main`, `Settings / Factory Reset Confirm Modal`.

## 6. Acceptance Criteria
- [ ] Toggling Desktop or Mobile UI style switches shell cleanly without restarting the app or losing state.
- [ ] Single-shell builds (`SALDO_UI=classic` or `SALDO_UI=modern`) hide the shell switcher automatically.
- [ ] Factory reset wipes all local data and returns cleanly to Onboarding.
