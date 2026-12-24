//! Account and credit card IPC commands.

use crate::state::ManagedState;
use crate::core::domain::FinanceAccount;
use crate::core::finance::{CreateAccountInput, FinanceService};
use tauri::State;

/// Creates or updates a cash account or credit card off the UI thread.
#[tauri::command]
pub async fn save_account(
    state: State<'_, ManagedState>,
    input: CreateAccountInput,
) -> Result<FinanceAccount, String> {
    state
        .run_blocking(move |ctx| {
            let device_id = ctx.device_id.clone();
            let mut svc = FinanceService::new(&mut ctx.db, &device_id);
            let saved = svc.save_account(input).map_err(|e| e.to_string())?;
            ctx.mark_sync_dirty();
            Ok(saved)
        })
        .await
}

/// Deletes an account or credit card while preserving historical and paid current-month spending.
#[tauri::command]
pub async fn delete_account(
    state: State<'_, ManagedState>,
    account_id: String,
    reference_month_key: Option<String>,
) -> Result<(), String> {
    state
        .run_blocking(move |ctx| {
            let device_id = ctx.device_id.clone();
            let mut svc = FinanceService::new(&mut ctx.db, &device_id);
            svc.delete_account(&account_id, reference_month_key.as_deref())
                .map_err(|e| e.to_string())?;
            ctx.mark_sync_dirty();
            Ok(())
        })
        .await
}
