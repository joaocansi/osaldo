# 07 — Analytics & Cash-Flow Projections

## 1. Overview
Provides numerical and visual financial intelligence: 4-to-12-month cash-flow projections, expense breakdown (Fixed vs. Installment vs. Variable), 3-month average variance alerts, spending concentration across the month (days `1–10`, `11–20`, `21–31`), weekday spending distribution, top categories/merchants, and CSV export.

## 2. Business Rules (`@saldo/core`)
- **Cash-Flow Projection (`CashFlowProjection`):**
  - Computes `N` months (`4` in Classic bottom table, `3`–`12` in Analytics/Dashboard) starting from selected month.
  - Month 0 anchors to `currentCashBalance + plannedInflow - plannedOutflow - openCardInvoices`.
  - Subsequent months accumulate `projectedIncome - projectedExpense` (including active recurrences and future installments).
- **Expense X-Ray (`Fixed` · `Installment` · `Variable`):**
  - Splits monthly expenses into recurring, installment, and variable buckets with totals and percentages.
- **Month-Period Spending Concentration:**
  - Buckets monthly expenses into 3 periods:
    1. `Início do mês (dias 1–10)`
    2. `Meio do mês (dias 11–20)`
    3. `Final do mês (dias 21–31)`
  - Computes transaction count, total cents, and `%` of monthly expenses per period.
- **Category Ranking & 3-Month Variance:**
  - Ranks categories descending by spend; compares current month vs. trailing 3-month average to flag anomalies.
- **Period Range Switcher:** `Mês` (`1m`), `3m`, `6m`, `Ano` (`12m`) + month stepper.
- **KPI Strip (6 KPIs in Classic):**
  - `Saldo Disponível`, `Entradas`, `Saídas`, `Faturas Abertas`, `Resultado Líquido`, `Projetado Fim Mês`.
  - Note: Do NOT clutter Modern Dashboard/Analytics with unused "Taxa de poupança" empty cards; expand active panels cleanly to eliminate dead whitespace.

## 3. Data & Hooks
- **Sources:** `accounts`, `transactions`, `recurrence_rules`, `budgets` (read-only derived aggregates).
- **Hooks:**
  - `useAnalytics(month, range)` → `{ kpis, projections, expenseXRay, concentration, weekdayDistribution, topCategories, varianceAlerts, exportCsv }`

## 4. UI Specifications (All 4 Targets)
| Target | Experience |
| --- | --- |
| **Desktop Classic** | `Análises` tab: dense multi-panel accounting report (KPI strip, Fixed/Installment/Variable table, Month-Period Concentration table, Category breakdown table, 6-month evolution table, CSV export) + `Projeção Trimestral` & `Concentração & Categorias` bottom slide/docked panels in `Razão`. |
| **Desktop Modern** | `Análises` tab + `Início` dashboard: full-width responsive cards (no dead whitespace), cash-flow projection area/bar chart, spending concentration chart (`Início / Meio / Fim do mês`), weekday bars, top merchants/categories, period selector (`Mês | 3m | 6m | Ano`), CSV export. |
| **Mobile Classic** | Compact stacked analytical tables with tabular numerals and period switcher. |
| **Mobile Modern** | Clean vertical analytics cards with lightweight native charts, concentration chart, and category breakdown. |

## 5. Figma Reference
- Pages `01–04`: `Analytics / Overview`, `Dashboard / Home`, `Razão / Bottom Projection Drawer`.

## 6. Acceptance Criteria
- [ ] All projections match across Classic, Modern, and AI `query_finances(operation: 'cash_flow')` because all use the exact same `@saldo/core` function.
- [ ] Spending concentration sums to `100%` of monthly expenses across the 3 day buckets.
- [ ] No layout dead space or truncated numbers on any supported viewport size.
