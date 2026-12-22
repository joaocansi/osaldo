# AGENTS.md — Saldo Engineering Governance (Rust + Tauri 2 · Classic Ledger)

This file defines mandatory rules for every AI agent and contributor working on **Saldo** (`src-tauri/src/core/` in Rust + `src-tauri/` Tauri 2 host + `src/` React Classic UI for Desktop & Mobile).

---

## 1. Core Architectural Laws (Non-Negotiable)

1. **100% of Business Logic Lives in Pure Rust (`src-tauri/src/core/`)**
   - Domain entities, integer-cent financial math, month-aware projections, infinite monthly recurrences, installment expansion, credit card invoice statuses (`empty`/`open`/`partial`/`paid`), historical-preserving account deletion, multi-month analytics ranges (`1M`–`12M`/custom), local queries, voice transcript parsing, embedded SQLite (`rusqlite`), E2EE cryptography (`Argon2id` + `AES-256-GCM`), and Google Drive `appDataFolder` sync MUST live exclusively in `src-tauri/src/core/`.
   - `src-tauri/src/core/` MUST have zero dependency on `tauri` or UI APIs so business logic stays cleanly decoupled from IPC commands (`src-tauri/src/commands/`).
2. **English Comments in All Rust Code**
   - Every Rust module, struct, enum, and non-trivial function MUST include clear English comments explaining invariants, ownership/borrowing decisions, and financial rules.
3. **Classic Ledger Only — Clean Cross-Platform Separation**
   - Modern UI is retired. Saldo uses **Classic Ledger** exclusively across **Desktop** and **Mobile (Android/iOS)** with Light and Dark themes.
   - Desktop and Mobile share pure visual atoms (`src/components/shared/`) and Rust IPC hooks (`src/hooks/`), while keeping platform-ergonomic UI controls strictly separated:
     - `src/components/desktop/` & `src/shells/desktop/`: Desktop menu bar, inline grouped select dropdowns, calendar popovers, keyboard shortcuts (`Alt+1..8`, `F2`, `F3`, `Ctrl+K`), fixed Desktop shell regardless of window resize.
     - `src/components/mobile/` & `src/shells/mobile/`: Android/iOS safe-area header (hiding month switcher on Menu & Settings), 5-slot bottom bar with centered `+` & Microphone quick entry, 48dp Bottom Sheet pickers, 2-column Category Sheet, `Hoje`/`Ontem` + native date input, and Material toggle switch.
4. **Human-Friendly UI Copy (No Technical Jargon)**
   - Never expose implementation stack names (`Rust`, `Tauri`, `SQLite`, `Argon2id`, `OAuth PKCE`) or legacy framework names in user-facing UI text.
   - In Sync settings, state simply that data is protected with end-to-end encryption (**AES-256**).
   - In `Razão`, label the payment source column **`MEIO`** (never ambiguous `CONTA`) and display a neutral left-side `MethodIcon` distinguishing cash accounts from credit cards.

---

## 2. Mandatory Componentization & Parity Rules

1. **One Component / Screen / Modal Per File (<= 300 lines target)**
   - Primitives live in `src/components/{shared,desktop,mobile}/`.
   - Modals live in `src/modals/`.
   - Desktop tabs live in `src/shells/desktop/`, Mobile screens live in `src/shells/mobile/`.
2. **Default Desktop + Mobile Parity**
   - Unless explicitly scoped by the user, every feature, fix, or visual update MUST be reflected across both `src/shells/desktop/` and `src/shells/mobile/`, backed by `src-tauri/src/core/` + `src-tauri/src/commands/`.
3. **Mandatory Verification Before Finishing**
   - Run `cargo test --manifest-path src-tauri/Cargo.toml` (0 failures, 0 warnings).
   - Run `pnpm typecheck && pnpm build`.
   - Update feature docs in `docs/` and Figma file (`OfzwUMxJ88JidIvLzvH4e6`) when UI changes.
