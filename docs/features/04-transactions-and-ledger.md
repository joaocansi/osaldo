# 04 — Transactions, Ledger Register & Agenda

## 1. Overview
The core financial ledger supporting expenses, incomes, transfers, and card payments — presented as a high-density running-balance accounting register (`Razão`) in Classic and a filterable list + monthly calendar (`Agenda`) in Modern.

## 2. Business Rules (`@saldo/core`)
- **Transaction Types:** `expense` | `income` | `transfer` | `cardPayment`.
- **Statuses:** `paid` | `pending` | `planned`.
- **Fixed Categories (`financeCategories`):**
  `Alimentação`, `Moradia`, `Transporte`, `Lazer`, `Saúde`, `Educação`, `Assinaturas`, `Compras`, `Salário`, `Outros`.
- **Validation:**
  - `name`: required (`1..160` chars).
  - `amountCents`: integer `> 0`.
  - `accountId`: required existing account/card.
  - `targetAccountId`: required for `transfer` and must differ from `accountId`.
  - `date` (transaction/purchase date) and `dueDate` (settlement/invoice date; defaults to `date`).
- **Running Balance (Ledger Register):**
  - Sorted by `date` (ascending or descending toggle).
  - Anchored to opening base of selected month (or single selected account).
  - Cumulative balance updates per row: `+income`, `-expense`, `-cardPayment`, and `±transfer` when filtering a single account.
- **Filtering & Search:**
  - Filter by month (`‹ Mês Ano ›`), account/card, status (`all | pending | paid`), and free-text query matching `name`, `category`, or `accountName`.
- **CSV Export:**
  - Semicolon-delimited (`;`) UTF-8 CSV compatible with Brazilian Excel/LibreOffice:
    `data;vencimento;status;descricao;categoria;conta;tipo;valor`.
- **Agenda Persistence & Pre-filled Date:**
  - Remember user's last selected view mode (`Lista` vs `Agenda`) across tab switches.
  - Clicking a specific day in `Agenda` and then clicking `+ New Transaction` pre-fills the transaction date with that selected day.

## 3. Data & Hooks
- **Table:** `transactions`.
- **Hooks:**
  - `useTransactions(filters)` → `{ rows, runningRows, openingBase, filtered, createTransaction, updateTransaction, deleteTransaction, togglePaid, exportCsv }`
  - `useAgendaView(month)` → `{ viewMode, setViewMode, selectedDay, setSelectedDay, transactionsByDay }`

## 4. UI Specifications (All 4 Targets)
| Target | Experience |
| --- | --- |
| **Desktop Classic** | `Razão` home tab: wrapping `30px` toolbar (`+ Novo (F2)`, `Comando (Ctrl+K)`, `⇄ Transferir (F3)`, `+ Conta`, `‹ Mês ›`, `Status`, `Search`, `CSV`) + 6-KPI strip + collapsible `Plano de Contas` tree (`>= 1260px` docked, `< 1260px` left slide drawer) + sortable register table (`DATA`, `VENC.`, `STATUS`, `DESCRIÇÃO`, `CATEGORIA`, `CONTA`, `DÉBITO (-)`, `CRÉDITO (+)`, `SALDO ACUM.`, quick edit/delete, double-click edits, status pill toggles paid) + bottom `Projeção/Concentração` panel (`>= 1260px` docked, `< 1260px` bottom slide drawer). Keyboard shortcuts: `F2`, `F3`, `Ctrl+K`, `Ctrl+F`, `Alt+1..8`. |
| **Desktop Modern** | `Extrato` tab: persistent `Lista` / `Agenda` (Google Calendar-style monthly grid showing daily transaction counts & totals) switcher, filters, search, CSV export, and slide-over editor. |
| **Mobile Classic** | Compact ledger list with month stepper, search, status filter, running totals strip, tap row to edit/toggle status. |
| **Mobile Modern** | `Extrato` tab with persistent `Lista` / `Agenda` toggle, tap day to inspect/create with pre-filled date, swipe/tap actions, and bottom-bar `+` / voice quick launch. |

## 5. Figma Reference
- Pages `01–04`: `Ledger / Register`, `Ledger / Agenda`, `Transactions / Create-Edit Modal`.

## 6. Acceptance Criteria
- [ ] Creating, editing, deleting, and toggling `paid`/`pending` updates KPIs and running balance instantaneously.
- [ ] Account/card selector in transaction modal groups `CONTAS` and `CARTÕES DE CRÉDITO` with distinct icons and badges both open and closed.
- [ ] Switching away from `Agenda` and returning preserves `Agenda` mode; creating from a selected calendar day pre-fills that date.
- [ ] CSV export produces valid semicolon-delimited Brazilian format.
