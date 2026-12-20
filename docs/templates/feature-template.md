# NN — <Feature Name>

> Copy this file to `docs/features/<nn>-<kebab-name>.md` and register it in `docs/README.md` before writing code.

## 1. Overview
Brief description of the user problem solved by this feature and its scope.

## 2. Business Rules (`@saldo/core`)
- List all domain invariants, calculations (in integer cents), validation rules, and edge cases.
- Specify how this feature interacts with existing entities (`accounts`, `transactions`, `budgets`, `recurrences`, `sync`).

## 3. Data, Persistence & Sync Impact
- **SQLite tables/columns:** (list any schema changes and migration steps)
- **Drive Sync (`schemaVersion`):** (confirm backward/forward compatibility across Classic & Modern, Mobile & Desktop)
- **Shared Hooks (`@saldo/shared-hooks`):** (list hooks, inputs, return shape, and actions)

## 4. UI Specifications (All 4 Targets Required)

| Target | Experience & Key Components |
| --- | --- |
| **Desktop Classic** | (Electron Classic — sharp `3px` tables/panels/modals, keyboard shortcuts, responsive behavior) |
| **Desktop Modern** | (Electron Modern — cards/charts/visual layout) |
| **Mobile Classic** | (React Native Classic — dense utilitarian mobile layout) |
| **Mobile Modern** | (React Native Modern — modern mobile cards/sheets/gestures) |

## 5. Figma Reference
- **Figma Page(s):** `01–05`
- **Frame Names:** (list exact frame names for Light/Dark and Empty/Populated/Error states)
- **Figma Link:** `<paste Figma frame URL>`

## 6. Acceptance Criteria & Parity Checklist
- [ ] Business logic + unit tests implemented in `packages/core`
- [ ] Shared hooks implemented in `packages/shared-hooks`
- [ ] Implemented in **Desktop Classic** (components <= 250–300 lines)
- [ ] Implemented in **Desktop Modern** (components <= 250–300 lines)
- [ ] Implemented in **Mobile Classic** (components <= 250–300 lines)
- [ ] Implemented in **Mobile Modern** (components <= 250–300 lines)
- [ ] Registered/updated in `docs/README.md`
- [ ] Figma frames created/updated and linked in `docs/design/figma-spec.md`
