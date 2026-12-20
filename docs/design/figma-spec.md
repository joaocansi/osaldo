# Saldo — Figma Documentation & Sync Specification

Figma is the **visual source of truth** for all 4 Saldo interfaces (**Desktop Classic**, **Desktop Modern**, **Mobile Classic**, **Mobile Modern**). Every new feature and every visual/UX update MUST be documented in Figma and reflected in the inventory below.

---

## 1. Live Figma File & Page Structure

- **Master File:** [`Saldo — Design System & Interfaces`](https://www.figma.com/design/OfzwUMxJ88JidIvLzvH4e6)
- **File Key (`fileKey`):** `OfzwUMxJ88JidIvLzvH4e6`
- **Variable Collection:** `Saldo Tokens` (`VariableCollectionId:1:6`, 29 scoped tokens with CSS `var(--saldo-...)` syntax)

Organized into 3 canonical pages (Starter plan limit, grouped by sections inside each page):

| Page | Page ID | Contents & Starter Frames |
| --- | --- | --- |
| `00 — Tokens & Components` | `0:1` | Color swatches, `Saldo Tokens` variables, and reusable components: `Classic / LedgerButton / Primary` (`1:77`), `Classic / LedgerTextField` (`1:79`), `Classic / LedgerSelectField (Card)` (`1:83`), `Modern / HeroBalanceCard` (`1:90`), plus shared modals. |
| `01 — Classic (Desktop & Mobile)` | `1:4` | Desktop Classic (`1440×900`, Razão `2:2`) + Mobile Classic (`390×844`, Razão `2:113`) — all Classic tabs & slide-over panels. |
| `02 — Modern (Desktop & Mobile)` | `1:5` | Desktop Modern (`1440×900`, Início `2:140`) + Mobile Modern (`390×844`, Início + Option 1 Bottom Bar `2:181`) — all Modern screens & sheets. |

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
