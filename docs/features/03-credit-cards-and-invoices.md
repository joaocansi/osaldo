# 03 — Credit Cards & Invoices

## 1. Overview
Users track credit cards with limits, closing/due days, card brand, last 4 digits, visual card style, monthly invoice cycles, available limit, utilization percentage, and invoice payments from cash accounts.

## 2. Business Rules (`@saldo/core`)
- **Card Attributes:**
  - `kind: 'card'`
  - `creditLimitCents >= 0`
  - `closingDay: 1..28`, `dueDay: 1..28`
  - `cardBrand`: `mastercard | visa | elo | amex | hipercard | other` (optional)
  - `lastFourDigits`: sanitized 1–4 numeric digits (optional)
  - `cardStyle`: optional visual preset for Modern shell (ignored cleanly by Classic shell)
- **Invoice Cycle Assignment:**
  - Purchases on a card are assigned to the invoice period based on purchase `date` vs `closingDay` (purchases on/after `closingDay` roll into the next invoice cycle; due date resolves to `dueDay` of the invoice month).
  - Installment purchases on a card automatically land in consecutive monthly invoices.
- **Invoice Summary (`CardInvoiceSummary`):**
  - `totalChargesCents`: sum of card expenses in invoice period.
  - `paidCents`: sum of `cardPayment` transactions targeting this card in period.
  - `remainingCents = max(0, totalChargesCents - paidCents)`.
  - `availableLimitCents = creditLimitCents - totalOpenInvoicesAcrossPeriods`.
  - `usageRatio = creditLimitCents > 0 ? usedCents / creditLimitCents : 0`.
- **Invoice Payment Validation (`InvoicePaymentValidation`):**
  - Must select an active non-card source account and `amountCents > 0`.
  - If paying the invoice makes the source cash account balance negative, core flags `requiresNegativeBalanceConfirmation: true` and UI MUST prompt the user before committing.
  - Creates a `type: 'cardPayment'` transaction deducting from source account without double-counting as a new category expense.

## 3. Data & Hooks
- **Tables:** `accounts` (`kind = 'card'`) + `transactions` (`account_id = cardId` or `type = 'cardPayment'`).
- **Hooks:**
  - `useCreditCards(month)` → `{ summary, overviews, createCard, updateCard, deleteCard }`
  - `useInvoicePayment(cardId, period)` → `{ summary, validate(draft), submitPayment(draft, confirmed) }`

## 4. UI Specifications (All 4 Targets)
| Target | Experience |
| --- | --- |
| **Desktop Classic** | `Cartões` tab: `30px` toolbar (`+ Novo cartão`, open invoices / available / global usage summary, month stepper) + spreadsheet (`CARTÃO`, `CICLO`, `LIMITE`, `FATURA MÊS`, `DISPONÍVEL`, `USO`, `AÇÕES`: `Fatura`, `Pagar`, `Editar`). Compact `Pagar Fatura` & `Novo Cartão` sharp `3px` modals. |
| **Desktop Modern** | `Cartões` tab: compact horizontal credit card visual + key metrics (limit, spent, available, usage bar, closing/due dates) directly visible without clicking; click opens invoice detail & `Pagar fatura`. |
| **Mobile Classic** | Compact card rows showing name, `••1234`, invoice amount, limit usage %, and quick `Pagar` action. |
| **Mobile Modern** | Rich credit card cards (Option 2 layout) showing brand, last 4 digits, current invoice, available limit, progress bar, and closing/due dates directly on the card; tap for full invoice transactions & payment. |

## 5. Figma Reference
- Pages `01–04`: `Cards / List`, `Cards / Invoice Details`, `Cards / Create-Edit Modal`, `Cards / Pay Invoice Modal`.

## 6. Acceptance Criteria
- [ ] Card limit, current invoice, available limit, and usage % are visible at a glance without opening details.
- [ ] Paying an invoice reduces `remainingCents` and deducts from the chosen cash account without duplicating expense totals.
- [ ] Negative source balance triggers explicit confirmation dialog before saving.
- [ ] Card purchases automatically compute the right invoice cycle from `closingDay` and `dueDay`.
