//! Profile, theme, AI provider, live AI consultation, and factory-reset IPC commands.

use crate::core::domain::{
    add_months_to_key, current_month_key, now_millis, AiSettings, AppearanceSettings,
};
use crate::core::finance::{
    build_financial_context_prompt, expand_transactions_through_month,
    process_voice_actions_with_ai, query_ai_provider, AiChatMessage, AiQueryResponse,
    AiVoicePlanResponse,
};
use crate::commands::sync::upload_remote_factory_reset;
use crate::core::sync::SYNC_RESET_MARKER_KEY;
use crate::secrets::keys;
use crate::state::{ManagedState, SyncExecutionLock};
use tauri::State;

/// Persists the user's local display name off the UI thread.
#[tauri::command]
pub async fn save_display_name(
    state: State<'_, ManagedState>,
    name: String,
) -> Result<(), String> {
    let trimmed = name.trim().to_string();
    if trimmed.is_empty() {
        return Err("Informe um nome válido.".into());
    }
    state
        .run_blocking(move |ctx| {
            ctx.save_preference("profile.display_name", &trimmed, true)
                .map_err(|e| e.to_string())
        })
        .await
}

/// Updates Classic theme mode (`"light"` or `"dark"`) off the UI thread.
#[tauri::command]
pub async fn update_theme(
    state: State<'_, ManagedState>,
    theme_mode: String,
) -> Result<(), String> {
    let mode = if theme_mode == "dark" { "dark" } else { "light" };
    state
        .run_blocking(move |ctx| {
            ctx.save_preference(
                "appearance.settings",
                &AppearanceSettings {
                    theme_mode: mode.to_string(),
                },
                true,
            )
            .map_err(|e| e.to_string())
        })
        .await
}

/// Persists the preferred display mode for Fixed & Agenda (`"list"` or `"calendar"`).
#[tauri::command]
pub async fn update_fixed_view_mode(
    state: State<'_, ManagedState>,
    view_mode: String,
) -> Result<(), String> {
    let mode = if view_mode == "calendar" {
        "calendar"
    } else {
        "list"
    };
    state
        .run_blocking(move |ctx| {
            ctx.save_preference("ui.fixed_view_mode", &mode, true)
                .map_err(|e| e.to_string())
        })
        .await
}

/// Updates AI provider settings (`provider`: `"openai" | "openrouter" | "custom"`, `endpoint`, `model`)
/// and optionally stores or clears the API key inside the local secure store.
#[tauri::command]
pub async fn update_ai_settings(
    state: State<'_, ManagedState>,
    provider: Option<String>,
    endpoint: String,
    model: String,
    api_key: Option<String>,
    clear_api_key: Option<bool>,
    voice_enabled: Option<bool>,
) -> Result<(), String> {
    state
        .run_blocking(move |ctx| {
            let existing = ctx
                .db
                .get_preference("ai.settings")
                .ok()
                .flatten()
                .and_then(|p| serde_json::from_str::<AiSettings>(&p.value_json).ok())
                .unwrap_or_default();

            let clean_endpoint = endpoint.trim().to_string();
            let resolved_provider = match provider.as_deref() {
                Some("openai") => "openai".to_string(),
                Some("openrouter") => "openrouter".to_string(),
                Some("custom") => "custom".to_string(),
                _ => {
                    if clean_endpoint.to_lowercase().contains("openrouter") {
                        "openrouter".to_string()
                    } else if clean_endpoint.to_lowercase().contains("openai") {
                        "openai".to_string()
                    } else {
                        "custom".to_string()
                    }
                }
            };

            let settings = AiSettings {
                provider: resolved_provider,
                endpoint: clean_endpoint,
                model: model.trim().to_string(),
                voice_enabled: voice_enabled.unwrap_or(existing.voice_enabled),
            };
            ctx.save_preference("ai.settings", &settings, false)
                .map_err(|e| e.to_string())?;

            if clear_api_key.unwrap_or(false) {
                ctx.secrets
                    .remove(keys::AI_API_KEY)
                    .map_err(|e| e.to_string())?;
            } else if let Some(key) = api_key {
                let trimmed = key.trim();
                if !trimmed.is_empty() {
                    ctx.secrets
                        .set(keys::AI_API_KEY, trimmed.to_string())
                        .map_err(|e| e.to_string())?;
                }
            }
            Ok(())
        })
        .await
}

/// Toggles whether hold-to-talk audio entry on the `+` button is enabled.
#[tauri::command]
pub async fn set_voice_entry_enabled(
    state: State<'_, ManagedState>,
    enabled: bool,
) -> Result<(), String> {
    state
        .run_blocking(move |ctx| {
            let mut settings = ctx
                .db
                .get_preference("ai.settings")
                .ok()
                .flatten()
                .and_then(|p| serde_json::from_str::<AiSettings>(&p.value_json).ok())
                .unwrap_or_default();
            settings.voice_enabled = enabled;
            ctx.save_preference("ai.settings", &settings, true)
                .map_err(|e| e.to_string())
        })
        .await
}

/// Processes a spoken PT-BR voice transcript through the configured AI provider (with deterministic
/// local fallback) to return one or more structured actions for `1/N` user confirmation.
#[tauri::command]
pub async fn process_voice_actions(
    state: State<'_, ManagedState>,
    transcript: String,
) -> Result<AiVoicePlanResponse, String> {
    let (settings, api_key, accounts) = state
        .run_blocking(|ctx| {
            let settings = ctx
                .db
                .get_preference("ai.settings")
                .ok()
                .flatten()
                .and_then(|p| serde_json::from_str::<AiSettings>(&p.value_json).ok())
                .unwrap_or_default();
            let api_key = ctx.secrets.get(keys::AI_API_KEY).map(String::from);
            let accounts = ctx.db.list_accounts(false).map_err(|e| e.to_string())?;
            Ok((settings, api_key, accounts))
        })
        .await?;

    process_voice_actions_with_ai(&settings, api_key.as_deref(), &transcript, &accounts)
        .await
        .map_err(|e| e.to_string())
}

/// Clears all local financial data and, when Google Drive is connected, propagates an
/// encrypted empty reset snapshot before disconnecting so old data does not resurrect.
#[tauri::command]
pub async fn factory_reset(
    state: State<'_, ManagedState>,
    sync_lock: State<'_, SyncExecutionLock>,
) -> Result<(), String> {
    let reset_id = format!("reset_{}", now_millis());
    upload_remote_factory_reset(&state, &sync_lock, &reset_id).await?;

    state
        .run_blocking(move |ctx| {
            ctx.db.wipe_all_data().map_err(|e| e.to_string())?;
            ctx.db
                .set_sync_meta(SYNC_RESET_MARKER_KEY, &reset_id)
                .map_err(|e| e.to_string())?;
            let _ = ctx.secrets.remove(keys::DRIVE_OAUTH_CREDENTIALS);
            let _ = ctx.secrets.remove(keys::SYNC_KEY_MATERIAL);
            ctx.last_sync_error = None;
            Ok(())
        })
        .await
}

/// Queries the user's configured AI provider (OpenAI, OpenRouter, or Custom OpenAI-compatible
/// endpoint) with live financial context built from SQLite for `month_key`.
#[tauri::command]
pub async fn ask_ai_assistant(
    state: State<'_, ManagedState>,
    messages: Vec<AiChatMessage>,
    month_key: String,
) -> Result<AiQueryResponse, String> {
    let (settings, api_key, system_prompt) = state
        .run_blocking(move |ctx| {
            let settings = ctx
                .db
                .get_preference("ai.settings")
                .ok()
                .flatten()
                .and_then(|p| serde_json::from_str::<AiSettings>(&p.value_json).ok())
                .unwrap_or_default();
            let api_key = ctx.secrets.get(keys::AI_API_KEY).map(String::from);
            let display_name = ctx
                .db
                .get_preference("profile.display_name")
                .ok()
                .flatten()
                .and_then(|p| serde_json::from_str::<String>(&p.value_json).ok());

            let accounts = ctx.db.list_accounts(false).map_err(|e| e.to_string())?;
            let raw_txs = ctx.db.list_transactions(false).map_err(|e| e.to_string())?;
            let recurrences = ctx.db.list_recurrences(false).map_err(|e| e.to_string())?;
            let budgets = ctx.db.list_budgets(false).map_err(|e| e.to_string())?;
            let horizon = add_months_to_key(&month_key, 3);
            let expanded = expand_transactions_through_month(&raw_txs, &recurrences, &horizon);

            let prompt = build_financial_context_prompt(
                &month_key,
                &current_month_key(),
                display_name.as_deref(),
                &accounts,
                &expanded,
                &budgets,
            );
            Ok((settings, api_key, prompt))
        })
        .await?;

    query_ai_provider(&settings, api_key.as_deref(), system_prompt, &messages)
        .await
        .map_err(|e| e.to_string())
}
