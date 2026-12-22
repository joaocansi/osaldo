//! Account and credit card IPC commands.

use crate::state::ManagedState;
use crate::core::domain::FinanceAccount;
use crate::core::finance::{CreateAccountInput, FinanceService};
use tauri::State;

/// Creates or updates a cash account or credit card.
#[tauri::command]
pub fn save_account(
    state: State<ManagedState>,
    input: CreateAccountInput,
) -> Result<FinanceAccount, String> {
    let mut ctx = state.0.lock().map_err(|_| "Estado interno bloqueado.")?;
    let device_id = ctx.device_id.clone();
    let mut svc = FinanceService::new(&mut ctx.db, &device_id);
    svc.save_account(input).map_err(|e| e.to_string())
}

/// Deletes an account or credit card while preserving historical and paid current-month spending.
#[tauri::command]
pub fn delete_account(
    state: State<ManagedState>,
    account_id: String,
    reference_month_key: Option<String>,
) -> Result<(), String> {
    let mut ctx = state.0.lock().map_err(|_| "Estado interno bloqueado.")?;
    let device_id = ctx.device_id.clone();
    let mut svc = FinanceService::new(&mut ctx.db, &device_id);
    svc.delete_account(&account_id, reference_month_key.as_deref())
        .map_err(|e| e.to_string())
}
