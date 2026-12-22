# Saldo — Figma Documentation & Sync Specification (Classic Ledger)

Figma is the **visual source of truth** for Saldo's unified **Classic Ledger** interfaces across **Desktop** and **Mobile (Android/iOS)** (Light & Dark themes).

---

## 1. Live Figma File & Page Structure

- **Master File:** [`Saldo — Classic Ledger (Desktop & Mobile)`](https://www.figma.com/design/OfzwUMxJ88JidIvLzvH4e6)
- **File Key (`fileKey`):** `OfzwUMxJ88JidIvLzvH4e6`
- **Variable Collections:** `Saldo Classic — Light` (`VariableCollectionId:23:2`) & `Saldo Classic — Dark` (`VariableCollectionId:23:21`)

| Page | Page ID | Contents & Live Frame IDs |
| --- | --- | --- |
| `00 — Foundations & Components` | `0:1` | Classic Light & Dark palette swatches, typography ramp (`Inter` + `JetBrains Mono`), Lucide neutral SVG icon kit, `SaldoMark` SVG, reusable buttons, badges, BRL input, grouped select trigger, Android switch, and 5-slot mobile bottom bar (`23:40`). |
| `01 — Desktop Classic (Tauri)` | `1:4` | **8 Desktop frames (`1280×820`):** `D01 · Razão (Light)` (`26:2`), `D02 · Razão (Dark)` (`26:472`), `D03 · Contas & Extrato` (`26:948`), `D04 · Cartões & Faturas` (`26:1160`), `D05 · Fixos & Agenda` (`27:2`), `D06 · Orçamentos & Análises` (`27:228`), `D07 · Configurações & Consultas` (`27:368`), `D08 · Modais Desktop` (`27:487`). |
| `02 — Mobile Classic (Android / Tauri)` | `1:5` | **12 Mobile frames (`390×844`):** `M01 · Razão (Light)` (`26:1329`), `M02 · Razão (Dark)` (`26:1581`), `M03 · Contas` (`26:1837`), `M04 · Cartões & Pagamentos` (`26:1992`), `M05 · Mais` (`26:2149`), `M06 · Configurações` (`26:2290`), `M07 · Novo Lançamento Sheet` (`27:601`), `M08 · Bottom Sheet Select` (`27:683`), `M09 · Category Picker 2 Col` (`27:784`), `M10 · Material DatePicker` (`27:876`), `M11 · Transferência` (`27:987`), `M12 · Análises & Orçamentos` (`27:1050`). |

---

## 2. Implemented UX Refinements (Ready for Next Figma Quota Window)

All 6 refinements below are live in the React + Rust codebase and queued to sync back to Figma once the Starter MCP quota resets:

1. Hide `< Dez 2026 >` month switcher in Mobile `Mais` (System Menu) and `Configurações` headers.
2. Integrate `Análises & Metas` into the main Mobile shell (Header + Bottom Bar) and add multi-month `PeriodRangeBar` (`1M | 3M | 6M | 12M | Personalizado`) on both Desktop and Mobile.
3. Add **Voice / Microphone** quick entry to the centered Mobile `+` action (`MobileQuickActionSheet` + `VoiceEntryModal`, plus hold-to-talk shortcut).
4. Match Mobile AI Provider settings to Desktop's exact 3-field layout (`Endpoint`, `Modelo`, `API Key` + `Salvar IA`).
5. Keep UI copy simple and human-friendly (no stack/implementation jargon; mention **AES-256** end-to-end encryption concisely in Sync settings).
6. Resolve `Contas` vs `Cartões` naming ambiguity in `Razão` by renaming the column to **`MEIO`** and rendering a neutral left-side `MethodIcon` (account vs card) on every row.
