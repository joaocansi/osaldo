# Saldo — Figma Documentation & Sync Specification

Figma is the **visual source of truth** for all 4 Saldo interfaces (**Desktop Classic**, **Desktop Modern**, **Mobile Classic**, **Mobile Modern**). Every new feature and every visual/UX update MUST be documented in Figma and reflected in the inventory below.

---

## 1. Live Figma File & Page Structure

- **Master File:** [`Saldo — Design System & Interfaces`](https://www.figma.com/design/OfzwUMxJ88JidIvLzvH4e6)
- **File Key (`fileKey`):** `OfzwUMxJ88JidIvLzvH4e6`
- **Variable Collection:** `Saldo Tokens` (`VariableCollectionId:1:6`, 29 scoped tokens with CSS `var(--saldo-...)` syntax)

Organized into 3 canonical pages (Starter plan limit, grouped by sections inside each page):

| Page | Page ID | Contents & Live Frame IDs |
| --- | --- | --- |
| `00 — Tokens & Components` | `0:1` | Color swatches, `Saldo Tokens` (29 variables), reusable components: `LedgerButton` (`1:77`), `LedgerTextField` (`1:79`), `LedgerSelectField` (`1:83`), `HeroBalanceCard` (`1:90`). |
| `01 — Classic (Desktop & Mobile)` | `1:4` | **8 Desktop Classic (`1440×900`):** Razão (`6:2`), Contas (`6:215`), Cartões (`6:298`), Fixos & Agenda (`6:359`), Orçamento (`6:438`), Análises (`6:508`), Consultas (`6:594`), Configurações (`6:629`). **4 Mobile Classic (`390×844`):** Razão (`6:688`), Contas & Cartões Dark (`6:719`), Fixos & Orçamento (`6:750`), Consultas & Config. (`6:781`). |
| `02 — Modern (Desktop & Mobile)` | `1:5` | **8 Desktop Modern (`1440×900`):** Início Dark Bento (`7:2`), Contas (`7:97`), Cartões Option 2 (`7:152`), Extrato & Agenda (`7:193`), Fixos & Orçamentos (`7:290`), Análises (`7:324`), Assistente (`7:367`), Configurações (`7:402`). **6 Mobile Modern (`390×844`):** Início (`8:13`), Contas Option 3 (`8:34`), Cartões Option 2 (`8:53`), Extrato Agenda (`8:68`), Voz Hold-to-Talk (`8:84`), Configurações (`8:101`). |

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
