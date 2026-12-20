# 01 — Onboarding & Local Profile

## 1. Overview
Saldo is **local-first and account-free**. On first launch, the user creates a local profile (display name) or restores an existing encrypted backup from Google Drive, without mandatory cloud registration.

## 2. Business Rules (`@saldo/core`)
- **Display Name:** Required trimmed string (`1..60` characters). Persisted in `preferences` (`key: 'profile.display_name'`, `synchronizable: true`).
- **Onboarding Completion:** Considered complete once `displayName` is non-empty OR a remote Google Drive backup has been restored.
- **Default Account Bootstrap:** When starting fresh with zero accounts, the user starts cleanly (or may create their first account immediately); no fake/mock transactions are injected in production.
- **Privacy Guarantee:** Zero telemetry; all data stays in local SQLite unless the user explicitly enables Google Drive E2EE sync.

## 3. Data & Hooks
- **Repository:** `SettingsRepository` (`preferences` table).
- **Hook:** `useProfile()` → `{ displayName, isOnboarded, saveDisplayName(name), isLoading }`.

## 4. UI Specifications (All 4 Targets)
| Target | Experience |
| --- | --- |
| **Desktop Classic** | Compact centered sharp-bordered window (`3px` radius) asking for local display name + option to restore encrypted Drive backup; static top label input (`34px`). |
| **Desktop Modern** | Clean centered welcome card with Saldo brand mark, display name input, and primary CTA (`Começar`) + secondary (`Restaurar do Google Drive`). |
| **Mobile Classic** | Compact utilitarian setup screen with sharp input, primary CTA, and Drive restore link. |
| **Mobile Modern** | Editorial welcome flow with Saldo mark, display name input, and Drive restore option. |

## 5. Figma Reference
- Page: `05 Shared Flows` — Frames: `Onboarding / Desktop Classic`, `Onboarding / Desktop Modern`, `Onboarding / Mobile Classic`, `Onboarding / Mobile Modern`.

## 6. Acceptance Criteria
- [ ] Empty/whitespace display name shows validation error and blocks submission.
- [ ] Restoring from Drive bypasses fresh setup and hydrates local SQLite immediately.
- [ ] Updating display name in Settings updates greetings/headers immediately across both shells.
