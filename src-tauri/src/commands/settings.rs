//! Profile, theme, AI provider, local query, and factory-reset IPC commands.

use crate::secrets::keys;
use crate::state::ManagedState;
use crate::core::domain::{current_month_key, now_millis, AiSettings, AppearanceSettings};
use crate::core::finance::{answer_local_query, expand_transactions_through_month, QueryAnswer};
use crate::core::sync::SYNC_RESET_MARKER_KEY;
use tauri::State;

/// Persists the user's local display name.
#[tauri::command]
pub fn save_display_name(state: State<ManagedState>, name: String) -> Result<(), String> {
    let trimmed = name.trim().to_string();
    if trimmed.is_empty() {
        return Err("Informe um nome válido.".into());
    }
    let ctx = state.0.lock().map_err(|_| "Estado interno bloqueado.")?;
    ctx.save_preference("profile.display_name", &trimmed, true)
        .map_err(|e| e.to_string())
}

/// Updates Classic theme mode (`"light"` or `"dark"`).
#[tauri::command]
pub fn update_theme(state: State<ManagedState>, theme_mode: String) -> Result<(), String> {
    let mode = if theme_mode == "dark" { "dark" } else { "light" };
    let ctx = state.0.lock().map_err(|_| "Estado interno bloqueado.")?;
    ctx.save_preference(
        "appearance.settings",
        &AppearanceSettings {
            theme_mode: mode.to_string(),
        },
        true,
    )
    .map_err(|e| e.to_string())
}

/// Updates AI provider settings (`endpoint`, `model`) and optionally saves the API key securely.
#[tauri::command]
pub fn update_ai_settings(
    state: State<ManagedState>,
    endpoint: String,
    model: String,
    api_key: Option<String>,
) -> Result<(), String> {
    let mut ctx = state.0.lock().map_err(|_| "Estado interno bloqueado.")?;
    let settings = AiSettings {
        provider: if endpoint.contains("openrouter") {
            "openrouter".to_string()
        } else if endpoint.contains("openai") {
            "openai".to_string()
        } else {
            "custom".to_string()
        },
        endpoint: endpoint.trim().to_string(),
        model: model.trim().to_string(),
        voice_enabled: true,
    };
    ctx.save_preference("ai.settings", &settings, false)
        .map_err(|e| e.to_string())?;

    if let Some(key) = api_key {
        let trimmed = key.trim();
        if !trimmed.is_empty() {
            ctx.secrets
                .set(keys::AI_API_KEY, trimmed.to_string())
                .map_err(|e| e.to_string())?;
        }
    }
    Ok(())
}

/// Clears all local financial data and marks a reset identifier for synced devices.
#[tauri::command]
pub fn factory_reset(state: State<ManagedState>) -> Result<(), String> {
    let ctx = state.0.lock().map_err(|_| "Estado interno bloqueado.")?;
    ctx.db.wipe_all_data().map_err(|e| e.to_string())?;
    let reset_id = format!("reset_{}", now_millis());
    ctx.db
        .set_sync_meta(SYNC_RESET_MARKER_KEY, &reset_id)
        .map_err(|e| e.to_string())?;
    Ok(())
}

/// Runs a deterministic local Portuguese query against the selected month's financial numbers.
#[tauri::command]
pub fn run_local_query(
    state: State<ManagedState>,
    prompt: String,
    month_key: String,
) -> Result<QueryAnswer, String> {
    let ctx = state.0.lock().map_err(|_| "Estado interno bloqueado.")?;
    let accounts = ctx.db.list_accounts(false).map_err(|e| e.to_string())?;
    let raw_txs = ctx.db.list_transactions(false).map_err(|e| e.to_string())?;
    let recurrences = ctx.db.list_recurrences(false).map_err(|e| e.to_string())?;
    let budgets = ctx.db.list_budgets(false).map_err(|e| e.to_string())?;
    let expanded = expand_transactions_through_month(&raw_txs, &recurrences, &month_key);

    Ok(answer_local_query(
        &prompt,
        &month_key,
        &current_month_key(),
        &accounts,
        &expanded,
        &budgets,
    ))
}
