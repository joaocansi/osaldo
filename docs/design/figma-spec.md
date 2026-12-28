# Saldo — Figma Documentation & Sync Specification (Classic Ledger)

Figma is the **visual source of truth** for Saldo's unified **Classic Ledger** interfaces across **Desktop** and **Mobile (Android/iOS)** (Light & Dark themes).

---

## 1. Live Figma File & Page Structure

- **Master File:** [`Saldo — Classic Ledger (Desktop & Mobile)`](https://www.figma.com/design/OfzwUMxJ88JidIvLzvH4e6)
- **File Key (`fileKey`):** `OfzwUMxJ88JidIvLzvH4e6`
- **Variable Collections:** `Saldo Classic — Light` (`VariableCollectionId:23:2`) & `Saldo Classic — Dark` (`VariableCollectionId:23:21`)

| Page | Page ID | Contents & Live Frame IDs |
| --- | --- | --- |
| `00 — Foundations & Components` | `0:1` | Classic Light & Dark palette swatches, unified sans-serif typography ramp (`Inter` / system sans-serif + `tabular-nums`), Lucide neutral SVG icon kit, `SaldoMark` SVG, reusable buttons, badges, BRL input, grouped select trigger, Android switch, and 5-slot mobile bottom bar (`23:40`). |
| `01 — Desktop Classic (Tauri)` | `1:4` | **8 Desktop frames (`1280×820`):** `D01 · Razão (Light)` (`26:2`), `D02 · Razão (Dark)` (`26:472`), `D03 · Contas & Extrato` (`26:948`), `D04 · Cartões & Faturas` (`26:1160`), `D05 · Fixos & Agenda` (`27:2`), `D06 · Orçamentos & Análises` (`27:228`), `D07 · Configurações & Consultas` (`27:368`), `D08 · Modais Desktop` (`27:487`). |
| `02 — Mobile Classic (Android / Tauri)` | `1:5` | **12 Mobile frames (`390×844`):** `M01 · Razão (Light)` (`26:1329`), `M02 · Razão (Dark)` (`26:1581`), `M03 · Contas` (`26:1837`), `M04 · Cartões & Pagamentos` (`26:1992`), `M05 · Mais` (`26:2149`), `M06 · Configurações` (`26:2290`), `M07 · Novo Lançamento Sheet` (`27:601`), `M08 · Bottom Sheet Select` (`27:683`), `M09 · Category Picker 2 Col` (`27:784`), `M10 · Material DatePicker` (`27:876`), `M11 · Transferência` (`27:987`), `M12 · Análises & Orçamentos` (`27:1050`). |

---

## 2. Implemented UX Refinements (Ready for Next Figma Quota Window)

All refinements below are live in the React + Rust codebase and queued to sync back to Figma once the Starter MCP quota resets:

1. Hide `< Dez 2026 >` month switcher in Mobile `Mais` (System Menu) and `Configurações` headers.
2. Integrate `Análises & Metas` into the main Mobile shell (Header + Bottom Bar) and add multi-month `PeriodRangeBar` (`1M | 3M | 6M | 12M | Personalizado`) on both Desktop and Mobile.
3. Add **Voice / Microphone** quick entry to the centered Mobile `+` action (`MobileQuickActionSheet` + `VoiceEntryModal`, plus hold-to-talk shortcut).
4. Match Mobile AI Provider settings to Desktop's exact 3-field layout (`Endpoint`, `Modelo`, `API Key` + `Salvar IA`).
5. Keep UI copy simple and human-friendly (no stack/implementation jargon; mention **AES-256** end-to-end encryption concisely in Sync settings).
6. Resolve `Contas` vs `Cartões` naming ambiguity in `Razão` by renaming the column to **`MEIO`** and rendering a neutral left-side `MethodIcon` (account vs card) on every row.
7. Unify typography to a single clean sans-serif font across all text, inputs, currency values, and dates (retiring monospace styling while keeping `tabular-nums` alignment).
8. Attach the custom range pickers (`De` / `até` via interactive `MonthYearPicker`) directly inside the active `Personalizado` group on Desktop and in an accented connected sub-panel on Mobile.
9. Expand Desktop `Consultas & Comando` to occupy 100% workspace width.
10. Center Desktop `Configurações` horizontally within a comfortable responsive `maxWidth: 1080px` container.
11. Enforce non-identical origin/destination accounts on transfers (filtered Destination picker, auto-swap on Origin collision, and Rust validation on both create and edit).
12. Open `+ Novo fixo / parcelado` directly in `recurringOnly` mode (`Fixa mensal (contínua)` first, `Parcelada` second — omitting `Única` and `Transferir`).
13. Render Desktop dropdowns, calendars, and month pickers via portaled auto-flip `DesktopPopover` to eliminate modal scroll clipping.
14. Separate `Fixos & Parcelados` into persisted `Lista` and interactive `Agenda` views (Desktop & Mobile) with per-day transaction counts, status colors, and click-to-inspect day details.
15. Add Classic tactile micro-feedback (`:hover`, `:active`, `:focus-visible`, subtle 110–180ms transitions), full keyboard accessibility (`Arrow`/`Enter`/`Space`/`Tab`/`Escape`/type-ahead in selects & calendars, native `<form>` Enter submission across all modals and settings).
16. Add dedicated individual views for each Credit Card (`CardDetailPanel` / Mobile Card Detail with charges, card-specific payments, limit usage, and month browsing) and upgraded individual Account statements (`AccountDetailPanel` / Mobile Account Detail showing all monthly movements including transfers and card invoice payments).
17. Implement live AI consultations (`Consultas IA`) powered by Rust `reqwest` supporting **OpenAI**, **OpenRouter**, and **Custom** OpenAI-compatible providers (retiring local manual commands).
18. Standardize toolbars with crisp vertical dividers separating Actions (left) from Filters/Summary (right), replace `Transferir` with `+ Lançamento` in `Contas`, equalize `MonthStepper` button & label heights, and remove the full-width progress bar above `LANÇAMENTOS DA FATURA`.
19. Redesign Mobile Classic lists and summaries for long titles and 6+ digit BRL amounts while preserving Classic Ledger identity: 2-column breathable KPI grids, structured 2-strip ledger rows (up to 2-line titles + right-aligned amount on top; status, date, payment method, and running balance below), tap-any-row `MobileTransactionSheet` replacing cramped inline edit/delete icons, 2×2 card metric blocks, and 2-line account/projection/analytics rows.
20. Make the 4-month `Projeção` section collapsible/hideable on both Mobile (`saldo.mobile.showProjection`, collapsed by default) and Desktop (`saldo.desktop.showProjection`, 1-click hide/show) so users only display projections when needed.
21. Replace high-glare Dark Mode accents with a **Calm Matte Graphite** palette globally across Desktop, Mobile, and Modals (`bg: #151920`, `accentBg: #2E4766`, `accentFg: #84A3C7`, `dangerBg: #6B2F34`, muted sage/rose/slate/ochre semantics `#6FA88C` / `#C97A7A` / `#7FA3CC` / `#C7A26B`, soft dark borders `greenBorder`/`redBorder`/`blueBorder`/`amberBorder`, and `:root` `color-scheme` sync).
22. Upgrade `MobileBottomSheet` to render via `createPortal(..., document.body)` with stacked z-index, real touch/pointer drag gestures (swipe down to dismiss, swipe up to expand to `92dvh`, top-of-scroll pull-down handoff), Android ghost-click protection, and native `WindowInsetsCompat` (`systemBars + ime`) padding in Android `MainActivity.kt` so headers, bottom bars, and slide-up sheets work reliably on Android 15+ edge-to-edge.
23. Migrate core UI primitives to **Material UI (`@mui/material`)** styled strictly to Classic Ledger tokens via a global `ThemeProvider` (`src/theme/muiTheme.ts`, Light & Calm Matte Dark, `borderRadius: 3px`, `disableElevation`, `backgroundImage: 'none'`): unified `AdaptiveModal` (`Dialog` on Desktop + `SwipeableDrawer` on Mobile), unified `AdaptiveSelect` (`Select`/`Menu` + `ListSubheader` on Desktop + stacked `SwipeableDrawer`/`List` on Mobile), MUI-backed `LedgerButton`, `LedgerTextField`, `LedgerCurrencyInput` (`InputAdornment`), `StatusBadge` (`Chip`), `MobileSwitch` (`Switch`), `ToolbarDivider` (`Divider`), `ToggleButtonGroup`, `LinearProgress`, `Snackbar`/`Alert`, Desktop `Collapse` for projections, and a Mobile Swipeable Edge peek bar opening the 4-month Projection `SwipeableDrawer`.
24. Unify all date and month/year selectors on **`@mui/x-date-pickers` + `dayjs` (`pt-BR`)** via `LocalizationProvider`, `AdaptiveDateField` (`DesktopDatePicker` + Mobile `Hoje`/`Ontem` chips + `MobileDatePicker`), and `MonthYearPicker` (`views={['year', 'month']}`), with `zIndex: 1450` strictly above MUI `Dialog` and `SwipeableDrawer` (`1300`) so calendars never render behind modals.
25. Complete Phase 4 Material UI polish: `DesktopMenuBar` backed by MUI `Tabs` + `Tooltip`, `MobileBottomNav` backed by MUI `BottomNavigation` with a uniform dynamic 5th slot (displays `Mais` on primary tabs/hub, and dynamically reflects the active sub-screen's icon + label + subtle `⌃` menu cue across `Análises`, `Fixos`, `Consultas`, and `Config.`, always returning to `Mais` on tap), Desktop `Tooltip` labels on icon actions, and MUI `LinearProgress` on all budget/card usage bars.
26. Upgrade Mobile WebView UX & native ergonomics (Android / iOS Tauri 2 + Tailwind CSS v4):
    - **Keyboard & WebView stability:** `interactive-widget=resizes-content`, `useMobileViewport` (`visualViewport` + native Android IME bridge + auto `scrollIntoView`), caret pinning on `LedgerCurrencyInput`, `blurActiveElement()` before opening nested pickers, hiding `MobileBottomNav` while the soft keyboard is active, and Tailwind CSS v4 (`@tailwindcss/vite`) wired to Classic Ledger `--saldo-*` theme tokens.
    - **Native Android feel:** LIFO `OnBackPressedCallback` bridge (`useMobileBackHandler`) closing nested pickers -> modals -> detail panels -> sub-screens before app exit, `WindowInsetsControllerCompat` status/navigation bar contrast sync with Light/Dark themes, native `performHapticFeedback` bridge (`haptics.ts`), and `@media (hover: hover) and (pointer: fine)` hover isolation + `touch-action: manipulation` + expanded touch hit-area on clickable `StatusBadge` controls.
    - **Personal finance ergonomics:** Mobile `TransactionModal` with auto-expanding multiline `Observações` input (1 to 4 rows), clickable month label in `MobileHeader` opening a 1-tap month/year jump sheet (`Ir para mês atual`), tactile `ButtonBase` ripple/press feedback on header & month stepper buttons, upgraded `MobileRazaoView` search (`40px`, clear `X`, segmented `Todos | Pendentes | Pagos` pills, clearable account filter), and global mobile confirmation `Snackbar` toasts.
27. Add Mobile-only opt-in WhatsApp-style hold-to-talk audio entry on the elevated center `+` button (Approach B1) & AI multi-action `1/N` review queue:
    - **Settings opt-in (Mobile only):** `Permitir lançar com áudio` toggle in Mobile `SettingsView` persisted via Rust `set_voice_entry_enabled` (voice entry UI removed from Desktop).
    - **Elevated center `+` (Approach B1):** Center `+` sits elevated (`-mt-6`, `48×48px` with subtle mic corner badge when audio is enabled) safely clear of Android 14/15+ bottom-center Circle to Search. Short tap opens `TransactionModal` directly; holding (`>= 220ms`) activates Android's native `SpeechRecognizer` (`__SALDO_ANDROID_SPEECH__` + runtime `RECORD_AUDIO` permission) with a floating WhatsApp-style recording pill (`MobileVoiceStatusPill`: timer, partial transcript, slide-left to cancel) and sends the final transcript on release exclusively to the configured AI provider via Rust `process_voice_actions` (no local deterministic parser; grounded with today's date + Portuguese weekday).
    - **Multi-entity `1/N` confirmation queue:** `AiActionReviewModal` (backed by `AdaptiveModal`) steps sequentially through proposed transactions, cash accounts, credit cards, and monthly budgets with `1/N` progress, `Confirmar` and `Negar` actions (automatically binding newly created accounts/cards to subsequent transactions in the same batch).
