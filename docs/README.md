# Saldo — Product Requirements & Architecture Index

This directory is the **single source of truth** for **Saldo** (`crates/saldo-core` in Rust + `src-tauri` Tauri 2 host + `src/` React Classic Ledger UI for Desktop & Mobile). Every feature in the application has a dedicated Markdown specification in `docs/features/` and is tracked below.

---

## Architecture & Governance Documents

| Document | Purpose |
| --- | --- |
| [`AGENTS.md`](../AGENTS.md) | Mandatory rules for AI agents & contributors (Rust Core-first, English comments, Desktop + Mobile Classic parity, clean non-technical UI copy). |
| [`docs/architecture/rust-tauri-architecture.md`](architecture/rust-tauri-architecture.md) | Rust workspace layout, Tauri 2 Desktop/Mobile entrypoints, cross-platform component mapping, and build prerequisites. |
| [`docs/design/figma-spec.md`](design/figma-spec.md) | Figma workspace structure (`OfzwUMxJ88JidIvLzvH4e6`), Classic Light & Dark tokens, and screen inventory. |
| [`docs/templates/feature-template.md`](templates/feature-template.md) | Standard template to copy whenever creating a new feature specification. |

---

## Feature Registry (Rust Core + Classic Desktop & Mobile)

| # | Feature | Specification | Rust Core Module | Desktop Classic | Mobile Classic | Figma Page |
| --- | --- | --- | --- | :---: | :---: | --- |
| 01 | Local Profile & Theme | [`01-onboarding-and-profile.md`](features/01-onboarding-and-profile.md) | `storage/sqlite` + `commands/settings` | Done | Done | `01` / `02` |
| 02 | Cash Accounts & Individual Statement | [`02-accounts-and-balances.md`](features/02-accounts-and-balances.md) | `finance/calculations` + `finance/service` | Done | Done | `01` / `02` |
| 03 | Credit Cards, Invoice Status & Payment History | [`03-credit-cards-and-invoices.md`](features/03-credit-cards-and-invoices.md) | `finance/calculations` + `finance/service` | Done | Done | `01` / `02` |
| 04 | Ledger (`Razão` with `MEIO` + Left Type Icons) | [`04-transactions-and-ledger.md`](features/04-transactions-and-ledger.md) | `finance/calculations` + `commands/ledger` | Done | Done | `01` / `02` |
| 05 | Infinite Monthly Recurrences & Installments | [`05-recurrences-and-installments.md`](features/05-recurrences-and-installments.md) | `finance/recurrence` + `finance/service` | Done | Done | `01` / `02` |
| 06 | Monthly Category Budgets | [`06-budgets.md`](features/06-budgets.md) | `finance/calculations` + `commands/budgets` | Done | Done | `01` / `02` |
| 07 | Multi-Month Analytics Range (`1M`–`12M` / Custom) & Projections | [`07-analytics-and-projections.md`](features/07-analytics-and-projections.md) | `finance/calculations` (`compute_analytics_range`) | Done | Done | `01` / `02` |
| 08 | Local Consultas & Voice / Microphone Entry | [`08-ai-assistant-and-voice.md`](features/08-ai-assistant-and-voice.md) | `finance/query` + `finance/voice_parser` | Done | Done | `01` / `02` |
| 09 | Encrypted Google Drive Sync (AES-256) | [`09-encrypted-drive-sync.md`](features/09-encrypted-drive-sync.md) | `sync/{cipher,snapshot,oauth,drive}` | Done | Done | `01` / `02` |
| 10 | Settings, AI Provider Parity & Factory Reset | [`10-settings-appearance-and-reset.md`](features/10-settings-appearance-and-reset.md) | `commands/settings` | Done | Done | `01` / `02` |
