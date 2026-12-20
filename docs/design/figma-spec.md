# Saldo — Figma Documentation & Sync Specification

Figma is the **visual source of truth** for all 4 Saldo interfaces (**Desktop Classic**, **Desktop Modern**, **Mobile Classic**, **Mobile Modern**). Every new feature and every visual/UX update MUST be documented in Figma and reflected in the inventory below.

---

## 1. Figma File & Page Structure

Use a single master Figma file: **`Saldo — Product Design System & Screens`** organized into 6 canonical pages:

| Page | Contents |
| --- | --- |
| `00 — Design Tokens & Components` | Brand mark (`Saldo`), Light & Dark color variables (Classic & Modern), typography scales (tabular numerals), radii (`3px` Classic vs `12–16px` Modern), and reusable component sets (`LedgerButton`, `LedgerTextField`, `LedgerSelectField` with account/card badges, `LedgerTable`, `ModernCard`, `BottomBar + VoiceFab`, `MonthStepper`). |
| `01 — Desktop Classic (Electron)` | High-density accounting frames at **`1440×900`** (docked panels) and **`1024×720`** (wrapped toolbar + slide-over `Contas` / `Resumo` drawers): Razão, Contas, Cartões, Fixos & Agenda, Orçamento, Análises, Consultas + `Ctrl+K`, Configurações. |
| `02 — Desktop Modern (Electron)` | Editorial desktop frames at **`1440×900`** and **`1024×720`**: Início, Contas, Cartões, Extrato (Lista & Agenda), Fixos, Orçamentos, Análises, Assistente, Configurações. |
| `03 — Mobile Classic (React Native)` | Dense utilitarian mobile frames at **`390×844`** (Light & Dark): Razão, Contas, Cartões, Fixos, Orçamento, Análises, Consultas, Configurações. |
| `04 — Mobile Modern (React Native)` | Modern mobile frames at **`390×844`** (Light & Dark): Início, Contas (category cards), Cartões (Option 2 rich cards), Extrato (Lista & Agenda), Bottom Bar + Hold-to-Talk Mic states (`idle`, `listening`, `processing`), Assistente, Configurações. |
| `05 — Shared Modals & Flows` | Cross-shell flows in Classic & Modern variants: Onboarding, Novo/Editar Lançamento (with grouped Account/Card selector), Nova Conta / Novo Cartão, Pagar Fatura, Novo Orçamento, Escopo de Recorrência/Parcela, Sync Passphrase & Account Change Confirm, Factory Reset Confirm. |

---

## 2. Mandatory Figma Update Rules (Features & Updates)

1. **New Feature:**
   - Before or alongside implementation, create frames on **all 4 target pages** (`01`–`04`) plus any new modals on `05`, covering **Light + Dark** and **Empty / Populated / Error** states.
   - Add the Figma frame link(s) to the feature's Markdown doc (`docs/features/<nn>-<feature>.md`) and to the table below.
2. **Feature Update:**
   - Whenever a layout, component, control height, modal, or interaction changes, update the affected Figma frames in the same change cycle and bump the **Last Synced** column below.
3. **Token Parity:**
   - Figma variables on page `00` MUST mirror `packages/design-tokens` (e.g., Classic light border `#BFC7D2`, dark border `#273042`, primary navy `#1E3A5F`, toolbar control height `30px`, form field height `34px`).

---

## 3. Master Screen & Modal Inventory

| Feature | Desktop Classic (`01`) | Desktop Modern (`02`) | Mobile Classic (`03`) | Mobile Modern (`04`) | Modals / Flows (`05`) | Figma Sync Status |
| --- | --- | --- | --- | --- | --- | --- |
| 01 Onboarding | Setup Window | Welcome Card | Setup Screen | Welcome Flow | Restore Drive Flow | Pending Setup |
| 02 Accounts | `Contas` Sheet + Details | `Contas` Cards + Inspector | `Contas` Compact List | `Contas` Category Cards | Create/Edit Account, Transfer | Pending Setup |
| 03 Credit Cards | `Cartões` Sheet + Invoice | `Cartões` Visual + Metrics | `Cartões` Compact List | `Cartões` Option 2 Cards | Create/Edit Card, Pay Invoice | Pending Setup |
| 04 Transactions | `Razão` (1440 & 1024 slide) | `Extrato` (Lista & Agenda) | `Razão` Mobile List | `Extrato` (Lista & Agenda) | Create/Edit Transaction | Pending Setup |
| 05 Fixed/Inst. | `Fixos & Agenda` Sheet | `Fixos` Table + Calendar | `Fixos` Compact List | `Fixos` Grouped List | Edit/Delete Scope Dialog | Pending Setup |
| 06 Budgets | `Orçamento` Sheet | `Orçamentos` Cards | `Orçamento` List | `Orçamentos` Cards | Create/Edit Budget | Pending Setup |
| 07 Analytics | `Análises` + Bottom Drawer | `Análises` + `Início` Bento | `Análises` Compact Tables | `Análises` Visual Cards | — | Pending Setup |
| 08 AI & Voice | `Consultas` + `Ctrl+K` | `Assistente` + Charts | `Consultas` Mobile | `Assistente` + Hold-to-Talk | Draft Confirm Table/Card | Pending Setup |
| 09 Drive Sync | Settings Sync Panel | Settings Sync Card | Settings Sync Section | Settings Sync Card | Passphrase & Account Change | Pending Setup |
| 10 Settings | `Configurações` 2-Col | `Configurações` Cards | `Configurações` List | `Configurações` List | Factory Reset Confirm | Pending Setup |
