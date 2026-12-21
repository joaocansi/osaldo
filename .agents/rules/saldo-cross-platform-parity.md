---
trigger: always_on
description: Mandatory 4-surface cross-platform parity and strict one-component-per-file rule for Saldo.
---

# Saldo Cross-Platform & Modularity Rule

1. **All 4 Surfaces By Default:** Unless the user explicitly restricts a request to a single platform (Desktop or Mobile) or a single UI flavor (Classic or Modern), EVERY feature, bugfix, visual update, input mask, modal, or refactor MUST be implemented across ALL 4 surfaces before finishing:
   - `apps/desktop/src/shells/classic/` (Electron — Classic)
   - `apps/desktop/src/shells/modern/` (Electron — Modern)
   - `apps/mobile/src/shells/classic/` (React Native — Classic)
   - `apps/mobile/src/shells/modern/` (React Native — Modern)
2. **One Component / Modal / Tab Per File:** Never bundle multiple reusable primitives, modals, or tabs into a single file. Keep shell entry files (`*DesktopShell.tsx`, `*MobileShell.tsx`) as thin aggregators.
3. **Zero Cross-Imports:** `shells/classic/` MUST NEVER import from `shells/modern/` and vice versa. Shared logic belongs in `@saldo/core` and `@saldo/shared-hooks`.
4. **Update Docs & Figma:** Keep `docs/features/`, `docs/README.md`, and `docs/design/figma-spec.md` + Figma file (`OfzwUMxJ88JidIvLzvH4e6`) synchronized whenever features or screens change.
