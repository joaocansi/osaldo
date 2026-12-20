# UI Shells & Design System Architecture

## 1. Dual-Interface Strategy (Classic vs. Modern)

Saldo ships **two completely distinct visual experiences** on **both** Desktop (Electron + React) and Mobile (React Native), backed by the exact same `@saldo/core` and `@saldo/shared-hooks`:

| Dimension | Classic (`Ledger Classic`) | Modern |
| --- | --- | --- |
| **Target Persona** | Data-first power users, keyboard-driven accounting workflow | Visual, everyday personal finance tracking |
| **Visual Language** | Sharp `3px` radii, `1px` hairline grid borders, zero shadows, tabular numerals, compact `30px` toolbars & `34px` inputs with static top labels | Generous spacing, soft card surfaces (`12–16px` radii), visual charts, hero balance card |
| **Desktop Home** | `Razão` (accounting register table + running balance + collapsible `Plano de Contas` & `Projeção/Concentração` slide panels) | `Início` (bento dashboard with Free-to-Spend hero, cash-flow projection chart, accounts/cards list, recent transactions) |
| **Mobile Navigation** | Compact top bar + dense utilitarian tabs & list rows | Bottom navigation bar with integrated central `+` / hold-to-talk microphone action |
| **AI UX** | Utilitarian `Consultas` log + `Ctrl+K` command palette (no chat bubbles or "AI sparkle" aesthetic) | Conversational `Assistente` with inline local charts + quick-entry voice/text sheet |
| **Themes** | Light & Dark (high-contrast slate/navy palette) | Light & Dark (neutral zinc/slate palette) |

---

## 2. Strict Shell Isolation

```text
apps/<desktop|mobile>/src/
├── shells/
│   ├── classic/
│   │   ├── ui/               # Classic primitives: LedgerButton, LedgerTextField, LedgerSelectField, LedgerTable, LedgerModal, LedgerPanel
│   │   ├── layout/           # ClassicShell, TopMenuBar, Toolbar, StatusBar, SlideDrawer
│   │   └── features/         # Thin feature screens (accounts, cards, ledger, fixed, budgets, analytics, consultas, settings)
│   └── modern/
│       ├── ui/               # Modern primitives: ModernCard, ModernButton, ModernInput, BottomSheet, MetricTile
│       ├── layout/           # ModernShell, Sidebar / BottomBar, VoiceFab
│       └── features/         # Thin feature screens (dashboard, accounts, cards, transactions, fixed, budgets, reports, assistant, settings)
└── App.tsx                   # Selects shell from Build Variant (SALDO_UI) or AppearanceSettings
```

### Isolation Rules
1. `shells/classic/` MUST NEVER import from `shells/modern/` (and vice versa).
2. Both shells import business state & actions **only** from `@saldo/shared-hooks` and `@saldo/core`.
3. Build variants MUST support dead-code elimination / separate packaging via `SALDO_UI`:
   - `SALDO_UI=classic` → ships only Classic shell (hides UI style switcher in Settings).
   - `SALDO_UI=modern` → ships only Modern shell (hides UI style switcher in Settings).
   - `SALDO_UI=both` → ships both shells and exposes the runtime switcher in Settings (Desktop and Mobile styles stored independently in `AppearanceSettings`).

---

## 3. Componentization & Hooks Standards

### 3.1 File Size Ceiling
- **Target:** 80–200 lines per file.
- **Hard ceiling:** **250–300 lines**. If a file exceeds 300 lines, split it into subcomponents or custom hooks before committing.

### 3.2 Thin Screens + Custom Hooks Pattern
Every feature screen follows this 3-layer split:
1. **Hook (`@saldo/shared-hooks` or feature `use*.ts`)**: subscribes to `@saldo/core`, computes derived view models, manages filter/sort/modal state, exposes clean action callbacks.
2. **Presentational Components (`components/*.tsx`)**: pure, small, focused components receiving props only (zero direct store or database imports).
3. **Screen Orchestrator (`*Screen.tsx`)**: composes layout + hook + components in `< 120` lines.

### 3.3 Desktop Responsiveness Rules (Electron)
- Desktop NEVER morphs into a mobile bottom-bar UI when resized narrow; it stays desktop-native:
  - Top menu bar overflows excess tabs into a `Mais ▾` classic popup menu below `1340px`.
  - Toolbars use `Wrap` so buttons and search bars flow cleanly onto a second row instead of clipping.
  - Side `Plano de Contas` and bottom `Projeção & Concentração` panels dock open at `>= 1260px` and collapse into smooth slide-over drawers (`▸ Contas`, `▴ Resumo`) below `1260px`.
  - All classic toolbar controls unify at exact **`30px`** height; all classic form inputs & selects unify at exact **`34px`** height with static top labels.

### 3.4 Mobile Ergonomics Rules (React Native)
- All touch targets >= `44×44` dp.
- Lists use virtualized rendering (`FlashList` / `FlatList`) for smooth 60fps scrolling with thousands of transactions.
- Voice capture supports **press-and-hold** on mobile (listening animation while held, release to process with inline loading ring) and **click-to-toggle** on desktop.
