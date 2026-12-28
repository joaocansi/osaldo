//! Shared Tauri 2 library entrypoint for BOTH Desktop and Mobile (Android/iOS).
//!
//! The `#[cfg_attr(mobile, tauri::mobile_entry_point)]` attribute automatically generates
//! the JNI / native mobile bootstrap symbol when compiled for Android or iOS.

pub mod commands;
pub mod core;
pub mod secrets;
pub mod state;

use crate::state::{AppContext, ManagedState, PendingOAuthState, SyncExecutionLock};
use tauri::Manager;

/// Boots the Tauri 2 runtime, initializes SQLite + secret storage, and registers all IPC commands.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // Load optional `.env.local` in workspace root for Google OAuth credentials during development.
    let _ = dotenvy::from_filename(".env.local");
    let _ = dotenvy::from_filename("../.env.local");
    let _ = dotenvy::dotenv();

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let app_dir = app
                .path()
                .app_data_dir()
                .unwrap_or_else(|_| dirs::data_local_dir().unwrap_or_default().join("saldo"));
            let ctx = AppContext::init(&app_dir).expect("failed to initialize local Saldo store");
            app.manage(ManagedState::new(ctx));
            app.manage(PendingOAuthState::default());
            app.manage(SyncExecutionLock::default());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::ledger::hydrate_app,
            commands::ledger::get_dashboard_view,
            commands::ledger::get_analytics_range,
            commands::ledger::export_csv,
            commands::ledger::seed_demo_data,
            commands::accounts::save_account,
            commands::accounts::delete_account,
            commands::transactions::create_transaction,
            commands::transactions::update_transaction,
            commands::transactions::delete_transaction,
            commands::transactions::toggle_transaction_paid,
            commands::transactions::pay_card_invoice,
            commands::transactions::parse_voice_entry,
            commands::budgets::save_budget,
            commands::budgets::delete_budget,
            commands::settings::save_display_name,
            commands::settings::update_theme,
            commands::settings::update_fixed_view_mode,
            commands::settings::update_ai_settings,
            commands::settings::set_voice_entry_enabled,
            commands::settings::process_voice_actions,
            commands::settings::factory_reset,
            commands::settings::ask_ai_assistant,
            commands::sync::get_sync_status,
            commands::sync::connect_google_drive,
            commands::sync::complete_oauth_callback,
            commands::sync::cancel_google_drive_connect,
            commands::sync::set_auto_sync,
            commands::sync::sync_now,
            commands::sync::list_sync_conflicts,
            commands::sync::resolve_sync_conflict,
            commands::sync::disconnect_google_drive,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Saldo Tauri application");
}
