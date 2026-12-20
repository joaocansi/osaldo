# 05 — Recurrences & Installments

## 1. Overview
Users schedule recurring monthly bills/incomes (e.g., rent, salary, subscriptions) and multi-month installment purchases (`1/12` .. `12/12`), with scope-aware editing and deletion ("only this one" vs "this and future occurrences").

## 2. Business Rules (`@saldo/core`)
- **Modes on Creation:**
  - `single` — one-off transaction.
  - `recurring` — creates a `FinanceRecurrence` rule (`recurrence_rules` table, `frequency: 'monthly'`, `status: 'active'`, `startsOn`, optional `endsOn`) + materializes/projects future monthly occurrences sharing `seriesId`.
  - `installment` — creates `N` (`2..60`) transactions sharing `installmentGroupId`, numbered `installmentNumber = 1..N`, `installmentCount = N`, spaced monthly from the initial `date`/`dueDate`.
- **Scope-Aware Edit & Delete:**
  - Editing or deleting a recurring or installment item MUST prompt the user for scope:
    - **`onlyThis` (`Somente esta`):** modifies/deletes only that single occurrence.
    - **`thisAndFuture` (`Esta e as próximas`):** updates/deletes this occurrence and all subsequent occurrences in the same `seriesId` or `installmentGroupId` (and updates/ends the recurrence rule accordingly).
- **Monthly Commitment Summary:**
  - Computes total committed fixed expenses (`isExpense && (isRecurring || isInstallment)`) for the active month, split by filter (`Todos`, `Recorrentes`, `Parcelados`).

## 3. Data & Hooks
- **Tables:** `recurrence_rules`, `transactions` (`series_id`, `installment_group_id`, `installment_number`, `installment_count`).
- **Hooks:**
  - `useFixedAndInstallments(month)` → `{ items, totalCommittedCents, filterKind, setFilterKind, togglePaid, editWithScope, deleteWithScope }`

## 4. UI Specifications (All 4 Targets)
| Target | Experience |
| --- | --- |
| **Desktop Classic** | `Fixos & Agenda` tab: `30px` toolbar (`+ Novo fixo`, `Todos (N)` / `Recorrentes` / `Parcelados` chips, `Comprometido: R$ ...`, inline month stepper) + spreadsheet (`VENC.`, `STATUS`, `DESCRIÇÃO`, `TIPO` [Recorrente / `Parcela X/Y`], `CATEGORIA`, `CONTA`, `VALOR`, `AÇÕES`: `Pagar`/`Desmarcar`, `Editar`, `Excluir`). Scope confirmation modal uses sharp `3px` 3-button classic dialog. |
| **Desktop Modern** | `Fixos` tab: KPI summary cards, list/table + monthly agenda calendar view, bank/account grouping view, inspector panel, and modern scope dialog. |
| **Mobile Classic** | Compact list of monthly fixed/installment items with due day, status badge, installment badge (`3/12`), and quick pay/edit actions. |
| **Mobile Modern** | Grouped mobile fixed/installments view with filter pills, monthly commitment header, due-date badges, and quick mark-as-paid. |

## 5. Figma Reference
- Pages `01–04`: `Fixed / List & Table`, `Fixed / Scope Confirmation Modal`.

## 6. Acceptance Criteria
- [ ] Creating a 12x installment generates 12 linked monthly rows (`1/12` .. `12/12`) with consistent `installmentGroupId`.
- [ ] Editing or deleting with "Esta e as próximas" leaves past occurrences untouched and updates all future ones.
- [ ] Monthly `Comprometido` total accurately sums all recurring and installment expenses for the selected month.
