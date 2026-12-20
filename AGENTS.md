# AGENTS.md — Saldo Engineering & Migration Governance

This file defines mandatory rules for every AI agent and contributor working on **Saldo** (TypeScript Monorepo: `packages/core` + React Native mobile + Electron/React desktop).

---

## 1. Core Architectural Laws (Non-Negotiable)

1. **All Business Logic Lives in `packages/core`**
   - Domain entities, calculations (balances, credit card invoices, cash-flow projections, budgets, recurrences, installments, analytics), validation, AI tool orchestration, and encrypted sync engine MUST live exclusively in `packages/core`.
   - UI apps (`apps/mobile` and `apps/desktop`) MUST NEVER implement financial math, persistence SQL, or sync crypto directly. They only consume `packages/core` use-cases/controllers via custom React hooks.
2. **Core Uses Platform Adapters (Hexagonal / Ports & Adapters)**
   - `packages/core` has zero dependency on React, React Native, Electron, or Node-only APIs.
   - All platform capabilities are injected through explicit adapter interfaces defined in `packages/core/src/ports/`:
     - `DatabaseAdapter` (SQLite: `better-sqlite3` on Electron, `op-sqlite` / `expo-sqlite` on React Native)
     - `SecretStoreAdapter` (OS Keychain / Electron `safeStorage` / RN Keychain)
     - `CryptoAdapter` (Argon2id + AES-256-GCM wire-compatible with Envelope v1)
     - `VoiceRecorderAdapter` (Desktop MediaRecorder / RN native audio recorder)
     - `DriveAuthAdapter` (OAuth 2.0 loopback on Electron / Google Sign-In on Mobile)
     - `FileExportAdapter` (Clipboard / save-dialog CSV export)
3. **100% Generic & Interoperable Data Layer**
   - Classic UI and Modern UI, as well as Mobile and Desktop, share the **exact same database schema, domain entities, preferences format, and encrypted Google Drive snapshot (`schemaVersion: 3`)**.
   - Switching between Classic and Modern — or syncing between Desktop Classic and Mobile Modern — MUST NEVER lose data, break formatting, or require migration.
4. **Strict Separation of Classic vs. Modern UI Shells**
   - Every platform app maintains two isolated UI shells that share hooks/state from `packages/core` but NEVER mix visual primitives:
     - `apps/desktop/src/shells/classic/` (Ledger Classic — high-density desktop accounting tables, sharp `3px` radii, keyboard-first)
     - `apps/desktop/src/shells/modern/` (Modern — editorial cards, visual charts, clean spacing)
     - `apps/mobile/src/shells/classic/` (Ledger Classic Mobile — dense utilitarian lists & compact strips)
     - `apps/mobile/src/shells/modern/` (Modern Mobile — wallet cards, bottom bar with hold-to-talk mic, visual dashboard)
   - Both apps must support building standalone **Classic**, standalone **Modern**, or **Both** via build flags (`SALDO_UI=classic|modern|both`).

---

## 2. Mandatory Code Quality & Componentization Rules

1. **No Giant Files (Hard Ceiling: 250–300 lines)**
   - Any screen, component, hook, or service file approaching **250 lines** MUST be split into focused subcomponents or hooks before merging.
   - Screens (`*Screen.tsx` / `*Page.tsx`) should act strictly as thin layout orchestrators connecting hooks to modular presentational components.
2. **Mandatory Componentization (React Native & Electron/React)**
   - Extract reusable UI primitives (`Button`, `Input`, `Select`, `Table`, `Modal`, `Badge`, `MonthStepper`, `KpiStrip`) into shell-specific design-system folders (`shells/classic/ui/` and `shells/modern/ui/`).
   - Never duplicate inline style blocks or complex JSX trees across screens.
3. **Use Custom Hooks (`use*`) for All State & Core Wiring**
   - Encapsulate subscriptions to `packages/core`, form state, filtering, keyboard shortcuts, voice capture, and modal workflows in dedicated hooks (`useLedgerRegister`, `useAccountBalances`, `useInvoicePayment`, `useVoiceCapture`, `useDriveSync`, etc.).
   - Keep JSX components purely declarative and easy to scan.
4. **English Code Comments & Docstrings**
   - All exported types, interfaces, hooks, adapters, and non-trivial functions MUST include concise English JSDoc comments explaining *why* and key invariants.

---

## 3. Mandatory Workflow for Every New Feature or Update

Whenever adding a **new feature** OR **updating an existing feature**, you MUST follow all 6 steps in order. Skipping any step leaves the task incomplete:

1. **Document First (`docs/features/`)**
   - **New feature:** Copy [`docs/templates/feature-template.md`](docs/templates/feature-template.md) to `docs/features/<nn>-<feature-name>.md` and fill in business rules, data contracts, UI specs for all 4 targets, and acceptance criteria.
   - **Feature update:** Update the corresponding `docs/features/<nn>-<feature-name>.md` with the changed rules, fields, and UI behavior.
2. **Register / Update Master Index (`docs/README.md`)**
   - Every feature MUST be listed in the **Feature Registry** table in [`docs/README.md`](docs/README.md) with links to its doc, Core module, UI target statuses, and Figma frame reference.
3. **Implement Core Logic & Tests (`packages/core`)**
   - Implement domain rules, repositories, and unit tests in `packages/core` first. Verify 100% pass before touching UI.
4. **Update ALL 4 UI Targets (No Partial Parity)**
   - Every user-facing feature or change MUST be reflected across all 4 targets (unless explicitly scoped out in the feature doc):
     - [ ] Electron — **Classic**
     - [ ] Electron — **Modern**
     - [ ] React Native — **Classic**
     - [ ] React Native — **Modern**
5. **Update Figma Documentation (`docs/design/figma-spec.md` + Live Figma File)**
   - Master Figma file: `https://www.figma.com/design/OfzwUMxJ88JidIvLzvH4e6` (`fileKey: OfzwUMxJ88JidIvLzvH4e6`, pages `0:1`, `1:4`, `1:5`).
   - Every new screen, modal, component, or visual update MUST be created/updated in Figma via the Figma MCP (`use_figma`) and recorded in [`docs/design/figma-spec.md`](docs/design/figma-spec.md) so Figma stays the visual source of truth for all interfaces.
6. **Verify Before Finishing**
   - Run typecheck (`tsc --noEmit`), linter, unit tests (`packages/core`), and UI/component tests.
   - Ensure no file violates the size limit and no business logic leaked into UI layers.
