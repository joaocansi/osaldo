---
trigger: always_on
description: Mandatory Desktop + Mobile Classic parity, Rust-first business logic, and one-component-per-file rules for Saldo.
---

# Saldo Cross-Platform & Modularity Rule (Rust + Tauri 2)

1. **All Business Logic in Rust (`src-tauri/src/core/`):** Every financial calculation, persistence query, recurrence rule, voice parser rule, or sync change MUST live in `src-tauri/src/core/` (zero dependency on `tauri`) with clear English comments and unit/integration tests.
2. **Desktop & Mobile Classic Parity By Default:** Unless explicitly scoped to a single platform, EVERY feature, fix, or visual update MUST be implemented across BOTH platforms:
   - Desktop Classic: `src/components/desktop/` + `src/shells/desktop/`
   - Mobile Classic (Android/iOS): `src/components/mobile/` + `src/shells/mobile/`
3. **Platform-Specific Ergonomics:** Keep Desktop controls (inline dropdowns, calendar popovers, keyboard shortcuts) and Mobile controls (48dp Bottom Sheet pickers, 2-column category sheets, `Hoje`/`Ontem` date chips, Material switch, center `+` Microphone quick entry) cleanly separated.
4. **One Component / Modal / Screen Per File:** Never bundle multiple primitives, modals, or screens into a single file. Keep `DesktopClassicShell.tsx` and `MobileClassicShell.tsx` as thin aggregators.
5. **Human-Friendly Copy:** Never expose technical stack jargon (`Rust`, `Tauri`, `SQLite`, `Argon2id`, `OAuth PKCE`) in user-facing UI text. Keep `MEIO` + left-side `MethodIcon` in `Razão`.
6. **Docs & Figma Sync:** Keep `docs/features/`, `docs/README.md`, and `docs/design/figma-spec.md` (+ Figma `OfzwUMxJ88JidIvLzvH4e6`) updated on changes.
