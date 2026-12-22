# Saldo — Rust Core + Tauri 2 Cross-Platform Architecture

## Overview

Saldo is built as a single-repository Rust + Tauri 2 application targeting **Desktop (Linux, Windows, macOS)** and **Mobile (Android, iOS)** with a unified **Classic Ledger** interface (Light & Dark themes).

```
crates/saldo-core/     Pure Rust domain engine, SQLite, E2EE crypto (Argon2id + AES-256-GCM), Drive sync
src-tauri/             Tauri 2 host (Desktop binary + Android/iOS mobile_entry_point) & typed IPC commands
src/                   React + TypeScript Classic UI with explicit Desktop vs Mobile ergonomic components
```

## Cross-Platform Component Mapping

| Capability | Desktop Classic (`src/components/desktop/`, `src/shells/desktop/`) | Mobile Classic (`src/components/mobile/`, `src/shells/mobile/`) |
| :--- | :--- | :--- |
| Navigation | 38px Top Menu Bar (`Alt+1..8`) + Bottom Status Bar | Android/iOS Safe-Area Header + 5-Slot Bottom Bar (`+` + Mic) |
| Month Switcher | Inline `< Dezembro 2026 >` on temporal tabs | Compact `< Dez 2026 >` in Header — **hidden on `Mais` & `Configurações`** |
| Quick Entry | `+ Novo (F2)`, `Voz`, `Transferir (F3)`, `Comando (Ctrl+K)` | Center `+` -> Quick Action Sheet (`Microfone`, `Manual`, `Transferir`); hold `+` for Voice |
| Account vs Card Clarity | `Razão` column **`MEIO`** + left-side `MethodIcon` + `Plano de Contas` icons | Dense 2-line rows with neutral `CategoryIcon` + left-side `MethodIcon` |
| Grouped Selection | `DesktopSelectField` inline dropdown (`CONTAS` vs `CARTÕES`) | `MobileSelectSheet` 48dp Bottom Sheet picker (`CONTAS` vs `CARTÕES`) |
| Category Selection | `DesktopSelectField` with neutral icons | `MobileCategorySheet` 2-column icon tile Bottom Sheet |
| Date Input | `DesktopDateField` interactive calendar popover | `MobileDateField` (`Hoje` / `Ontem` chips + native OS date picker) |
| Analytics & Budgets | `AnalyticsTab` + `BudgetsTab` with `PeriodRangeBar` (`1M/3M/6M/12M/Personalizado`) | `MobileAnalyticsView` integrated in main shell (Header + Bottom Bar) with `PeriodRangeBar` |
| AI Provider Settings | 3 fields (`Endpoint`, `Modelo`, `API Key`) + `Salvar IA` | Identical 3 fields (`Endpoint`, `Modelo`, `API Key`) + `Salvar IA` |
| Theme Toggle | Header button (`Claro`/`Escuro`) + Settings button | Header 1-tap icon + Native-feeling `MobileSwitch` in Settings |

## System Prerequisites for Native Tauri Builds

- **Rust core tests (runs anywhere with `cargo`):** `cargo test -p saldo-core`
- **Frontend typecheck & bundle:** `pnpm typecheck && pnpm build`
- **Linux Desktop native binary (`pnpm tauri:build`):** requires system WebKitGTK/GTK3 dev packages:
  ```bash
  sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
  ```
- **Android APK (`pnpm tauri:android:init && pnpm tauri:android:build`):** requires Android SDK/NDK (`ANDROID_HOME`, `NDK_HOME`) and Rust Android targets:
  ```bash
  rustup target add aarch64-linux-android armv7-linux-androideabi x86_64-linux-android
  ```
