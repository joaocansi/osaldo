# Saldo — Product Requirements & Architecture Index

This directory is the **single source of truth** for the Saldo TypeScript migration (`packages/core` + React Native + Electron/React). Every feature in the application MUST have a dedicated Markdown specification in `docs/features/` and be registered in the table below.

---

## Architecture & Governance Documents

| Document | Purpose |
| --- | --- |
| [`AGENTS.md`](../AGENTS.md) | Mandatory rules for AI agents & contributors (Core-first, 4-target UI parity, componentization, hooks, file size limits, Figma sync). |
| [`docs/architecture/monorepo-and-core.md`](architecture/monorepo-and-core.md) | Monorepo layout, Hexagonal Core + Adapters contracts, SQLite schema, and wire-compatible E2EE Google Drive sync. |
| [`docs/architecture/ui-shells-and-design-system.md`](architecture/ui-shells-and-design-system.md) | Strict separation of **Classic (Ledger Classic)** vs **Modern** UI shells on Electron and React Native, componentization & hooks conventions. |
| [`docs/design/figma-spec.md`](design/figma-spec.md) | Figma workspace structure, screen/component inventory, design tokens, and mandatory Figma update workflow. |
| [`docs/templates/feature-template.md`](templates/feature-template.md) | Standard template to copy whenever creating a new feature specification. |

---

## Feature Registry

> **Rule:** Any new feature MUST be added here and documented in `docs/features/`. Any feature update MUST update its spec, all 4 UI targets, and the Figma spec.

| # | Feature | Specification | Core Module | Desktop Classic | Desktop Modern | Mobile Classic | Mobile Modern | Figma Page |
| --- | --- | --- | --- | :---: | :---: | :---: | :---: | --- |
| 01 | Onboarding & Local Profile | [`01-onboarding-and-profile.md`](features/01-onboarding-and-profile.md) | `settings` | Spec Ready | Spec Ready | Spec Ready | Spec Ready | `05 Shared Flows` |
| 02 | Cash Accounts & Balances | [`02-accounts-and-balances.md`](features/02-accounts-and-balances.md) | `finance/accounts` | Spec Ready | Spec Ready | Spec Ready | Spec Ready | `01–04 Accounts` |
| 03 | Credit Cards & Invoices | [`03-credit-cards-and-invoices.md`](features/03-credit-cards-and-invoices.md) | `finance/cards` | Spec Ready | Spec Ready | Spec Ready | Spec Ready | `01–04 Cards` |
| 04 | Transactions, Ledger & Agenda | [`04-transactions-and-ledger.md`](features/04-transactions-and-ledger.md) | `finance/transactions` | Spec Ready | Spec Ready | Spec Ready | Spec Ready | `01–04 Ledger` |
| 05 | Recurrences & Installments | [`05-recurrences-and-installments.md`](features/05-recurrences-and-installments.md) | `finance/recurrences` | Spec Ready | Spec Ready | Spec Ready | Spec Ready | `01–04 Fixed` |
| 06 | Monthly Category Budgets | [`06-budgets.md`](features/06-budgets.md) | `finance/budgets` | Spec Ready | Spec Ready | Spec Ready | Spec Ready | `01–04 Budgets` |
| 07 | Analytics & Cash-Flow Projections | [`07-analytics-and-projections.md`](features/07-analytics-and-projections.md) | `finance/analytics` | Spec Ready | Spec Ready | Spec Ready | Spec Ready | `01–04 Analytics` |
| 08 | AI Assistant, Commands & Voice | [`08-ai-assistant-and-voice.md`](features/08-ai-assistant-and-voice.md) | `ai` | Spec Ready | Spec Ready | Spec Ready | Spec Ready | `01–04 AI & Voice` |
| 09 | Encrypted Google Drive Sync | [`09-encrypted-drive-sync.md`](features/09-encrypted-drive-sync.md) | `sync` | Spec Ready | Spec Ready | Spec Ready | Spec Ready | `05 Shared Flows` |
| 10 | Settings, Appearance & Factory Reset | [`10-settings-appearance-and-reset.md`](features/10-settings-appearance-and-reset.md) | `settings` | Spec Ready | Spec Ready | Spec Ready | Spec Ready | `01–04 Settings` |

---

## Baseline Reference

All feature specifications in this directory were reverse-engineered directly from the working Flutter codebase on branch `main` (commit `c10521a`) to ensure **zero feature regression** and **100% Drive sync & data interoperability** during the TypeScript migration.
