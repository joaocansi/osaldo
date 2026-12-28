//! Core financial logic: calculations, infinite recurrences, write use-cases,
//! local natural-language queries, and PT-BR voice transcript parsing.

pub mod ai_actions;
pub mod ai_client;
pub mod calculations;
pub mod query;
pub mod recurrence;
pub mod service;
pub mod voice_parser;

pub use ai_actions::{
    process_voice_actions_with_ai, AiProposedAction, AiVoicePlanResponse,
};
pub use ai_client::{
    build_financial_context_prompt, is_local_endpoint, query_ai_provider,
    resolve_chat_completions_url, AiChatMessage, AiQueryResponse,
};
pub use calculations::*;
pub use query::{answer_local_query, QueryAnswer};
pub use recurrence::{
    expand_transactions_through_month, expand_transactions_with_recurrences, RecurrenceTemplate,
};
pub use service::{
    CreateAccountInput, CreateTransactionInput, FinanceService, PayCardInvoiceInput,
    UpdateTransactionPatch,
};
pub use voice_parser::{parse_voice_transcript, VoiceEntryDraft};
