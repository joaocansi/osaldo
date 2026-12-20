# 08 — AI Assistant, Command Palette & Voice Capture

## 1. Overview
Natural-language financial querying and rapid transaction/account drafting via OpenAI-compatible APIs (OpenAI, OpenRouter, or Custom endpoint), supporting both text and voice capture — with **strict human-in-the-loop confirmation** before any write operation.

## 2. Business Rules (`@saldo/core`)
- **Provider Configuration (`AISettings`):**
  - Providers: `openai` (`https://api.openai.com/v1`, default `gpt-4.1-mini`), `openrouter` (`https://openrouter.ai/api/v1`), `custom`.
  - API key stored exclusively in `SecretStoreAdapter` (never in plain SQLite or synced snapshots).
  - Supports `testAIConnection()` returning clear diagnostic status.
- **Strict Read/Draft Tool Registry (`FinanceToolRegistry`):**
  - `query_finances`: read-only operations (`accounts`, `balance`, `transactions`, `month_summary`, `category_spending`, `budget_status`, `savings_plan`, `compare_months`, `cash_flow`, `invoices`), optional `visualize: true` to return a structured local `AIChart` payload (rendered locally, never ASCII/Mermaid).
  - `prepare_transaction`: builds a `TransactionDraft` for user review (`name`, `amount_cents`, `category`, `type: expense|income|transfer`, `account_ref`, `target_account_ref`, `purchase_date`, `status`, `installments: 1..60`). **Never saves automatically and never pays credit card invoices.**
  - `prepare_account`: builds an `AccountDraft` for user review. **Never saves automatically.**
  - Every tool execution is logged locally in `ai_tool_audit`.
- **Voice Capture Behavior (`voiceEnabled` preference):**
  - **Mobile (React Native):** Press-and-hold directly on the microphone icon in the bottom bar / quick-entry triggers immediate listening with active waveform/pulse animation; releasing stops recording, shows an inline loading spinner inside the circular mic button while transcribing + parsing, then presents the draft for confirmation.
  - **Desktop (Electron):** Click once to start listening, click again to stop and process.
  - When `voiceEnabled = false`, microphone buttons are hidden and AI runs text-only.

## 3. Data & Hooks
- **Tables:** `ai_conversations`, `ai_messages`, `ai_tool_audit` + `SecretStoreAdapter` for API key.
- **Hooks:**
  - `useAssistant()` → `{ conversations, activeConversation, sendPrompt, isRunning, confirmDraft, editDraft }`
  - `useVoiceCapture()` → `{ state: 'idle' | 'listening' | 'processing', startListening, stopAndProcess, cancel, error }`

## 4. UI Specifications (All 4 Targets)
| Target | Experience |
| --- | --- |
| **Desktop Classic** | **No "AI sparkle" chat aesthetic:** (1) `Ctrl+K` / `F4` floating utilitarian command palette over `Razão` returning compact draft tables (`Salvar`, `Editar`); (2) `Consultas` tab with plain `30px` top query bar (`Executar`, `Limpar`) and structured document/table log. |
| **Desktop Modern** | `Assistente` tab with conversation history sidebar, message stream, local `AIChartCard` visualizations, draft confirmation cards, and click-to-toggle voice input. |
| **Mobile Classic** | Compact command input & utilitarian query log with quick draft confirmation rows + voice button. |
| **Mobile Modern** | Integrated central bottom-bar action with **hold-to-talk microphone** (live listening animation + inline processing spinner on release) + full `Assistente` chat screen with local charts & draft cards. |

## 5. Figma Reference
- Pages `01–04`: `AI / Consultas & Command Palette (Classic)`, `AI / Assistant & Voice Capture (Modern)`.

## 6. Acceptance Criteria
- [ ] AI can NEVER mutate accounts, transactions, or pay invoices without explicit user confirmation.
- [ ] Charts returned by `visualize: true` are calculated and rendered locally from SQLite data.
- [ ] Mobile hold-to-talk starts on press-down, stops on release, shows circular loading state while processing, and handles permission denial gracefully.
- [ ] Desktop click-to-toggle starts on first click and processes on second click.
