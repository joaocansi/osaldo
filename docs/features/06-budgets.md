# 06 — Monthly Category Budgets

## 1. Overview
Users define monthly spending ceilings per category (`Alimentação`, `Moradia`, etc.) and monitor real-time spending progress, remaining margin, and warning thresholds (`OK`, `ATENÇÃO`, `ESTOURADO`).

## 2. Business Rules (`@saldo/core`)
- **Budget Entity (`FinanceBudget`):**
  - `id`, `category` (one of `financeCategories`), `limitCents > 0`.
  - One active budget per category (creating/updating for an existing category updates its ceiling cleanly).
- **Monthly Computation:**
  - `spentCents`: sum of all `isExpense` transactions in the selected month matching `budget.category`.
  - `remainingCents = limitCents - spentCents`.
  - `usagePercent = limitCents > 0 ? round(spentCents / limitCents * 100) : 0`.
  - **Status Thresholds:**
    - `remainingCents < 0` → **`ESTOURADO`** (red)
    - `usagePercent >= 80` → **`ATENÇÃO`** (amber)
    - otherwise → **`OK`** (green)

## 3. Data & Hooks
- **Table:** `budgets`.
- **Hooks:**
  - `useBudgets(month)` → `{ items, totalLimitCents, totalSpentCents, saveBudget, deleteBudget }`

## 4. UI Specifications (All 4 Targets)
| Target | Experience |
| --- | --- |
| **Desktop Classic** | `Orçamento` tab: `30px` toolbar (`ORÇAMENTO POR CATEGORIA (N METAS)`, `+ Nova meta`, inline month stepper) + aligned spreadsheet (`CATEGORIA`, `LIMITE`, `GASTO NO MÊS`, `RESTANTE`, `% USO`, `SITUAÇÃO`, `AÇÕES`: `Editar`, `Excluir`). Sharp `3px` create/edit modal with `LedgerSelectField` + `LedgerTextField`. |
| **Desktop Modern** | `Orçamentos` tab: summary strip + visual category budget cards with progress bars, color-coded thresholds, and clean create/edit modal. |
| **Mobile Classic** | Compact budget rows showing category, spent/limit, `%`, status tag, and tap to edit/delete. |
| **Mobile Modern** | Clean stacked category budget cards with progress bar, remaining amount, and `+ Nova meta` CTA. |

## 5. Figma Reference
- Pages `01–04`: `Budgets / Overview`, `Budgets / Create-Edit Modal`.

## 6. Acceptance Criteria
- [ ] Entering a limit `<= 0` shows an inline validation error.
- [ ] Threshold badges switch accurately at `80%` (`ATENÇÃO`) and `> 100%` (`ESTOURADO`).
- [ ] Table headers and row columns remain pixel-aligned across all desktop window sizes.
