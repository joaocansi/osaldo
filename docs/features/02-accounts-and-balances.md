# 02 — Cash Accounts & Balances

## 1. Overview
Users manage non-credit-card accounts (checking, digital, savings/reserve, investments, cash wallet, benefits) with real-time balances, monthly inflows/outflows, projected end-of-month balances, transfers, and account-level statements.

## 2. Business Rules (`@saldo/core`)
- **Canonical Account Kinds (`cashAccountKindOptions`):**
  - `account` — Conta corrente
  - `digital` — Conta digital
  - `savings` — Poupança / Reserva
  - `investment` — Investimentos
  - `cash` — Carteira / Dinheiro
  - `benefit` — Benefícios
  - Normalization accepts accented/PT-BR/EN aliases (e.g., `vr`, `va`, `caixinha`, `corretora`, `wallet`).
- **Balance Calculation (Integer Cents):**
  - `currentBalance = openingBalanceCents + sum(paid income) - sum(paid expense) - sum(paid cardPayment) + sum(paid transfer in) - sum(paid transfer out)`
  - `projectedBalance = currentBalance + plannedInflow(month) - plannedOutflow(month)`
  - Month inflows/outflows & net delta computed for the selected `YYYY-MM` period.
- **Account Lifecycle:**
  - Create, Edit (name, opening balance; kind locked after creation to protect accounting history), Archive/Unarchive, Delete (with confirmation; handles linked transactions cleanly).
- **Transfers:**
  - Requires at least 2 active non-card accounts (`accountId !== targetAccountId`).
  - Debits source account and credits target account atomically.
- **Account Details / Statement:**
  - Filters transactions by `accountId` OR `targetAccountId`, navigable by month (`‹ Mês Ano ›`), showing opening/current/projected balance and all movements.

## 3. Data & Hooks
- **Table:** `accounts` (`kind != 'card'`).
- **Hooks:**
  - `useCashAccounts(month)` → `{ summary, overviews, filterKind, setFilterKind, createAccount, updateAccount, archiveAccount, deleteAccount }`
  - `useAccountStatement(accountId, month)` → `{ account, balance, movements, month, setMonth }`

## 4. UI Specifications (All 4 Targets)
| Target | Experience |
| --- | --- |
| **Desktop Classic** | `Contas` tab: `30px` toolbar (`+ Nova conta`, `⇄ Transferir`, category filter chips `Todas (N)` + per-kind chips, inline month stepper) + full spreadsheet table (`CONTA`, `CATEGORIA`, `SALDO ATUAL`, `ENTRADAS`, `SAÍDAS`, `VARIAÇÃO MÊS`, `PROJETADO`, `AÇÕES`: `Extrato`, `Editar`). Clicking a row opens `LedgerClassicAccountDetails`. |
| **Desktop Modern** | `Contas` tab: grouped/filterable cards by account category with icons, month stepper (`‹ Mês Ano ›`), summary strip, `Transferir` (full label, never truncated to `Transf.`), and right-side inspector/details panel. |
| **Mobile Classic** | Compact account rows with category tag, current & projected balance, tap to open statement, quick `+ Conta` & `Transferir`. |
| **Mobile Modern** | Full-info account cards grouped by category (no per-card "Lançar" clutter), category filter chips with icons, month stepper, tap card to open account details & transactions. |

## 5. Figma Reference
- Pages `01–04`: `Accounts / List`, `Accounts / Details`, `Accounts / Create-Edit Modal`.

## 6. Acceptance Criteria
- [ ] All balances formatted in `pt-BR` (`R$ 1.555.555,10`), never abbreviated to `1.6M`.
- [ ] Month stepper shows projected balances for future months and historical deltas for past months.
- [ ] Transfers update both source and destination balances immediately and never inflate total income/expense KPIs.
- [ ] Account/Card selectors visually distinguish accounts (icon + neutral kind badge) from credit cards (card icon + blue `Cartão ••1234` badge).
