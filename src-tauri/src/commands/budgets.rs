//! Monthly category budget IPC commands.

use crate::state::ManagedState;
use crate::core::domain::FinanceBudget;
use crate::core::finance::FinanceService;
use tauri::State;

/// Creates or updates a category spending limit.
#[tauri::command]
pub fn save_budget(
    state: State<ManagedState>,
    id: Option<String>,
    category: String,
    limit_cents: i64,
) -> Result<FinanceBudget, String> {
    let mut ctx = state.0.lock().map_err(|_| "Estado interno bloqueado.")?;
    let device_id = ctx.device_id.clone();
    let mut svc = FinanceService::new(&mut ctx.db, &device_id);
    svc.save_budget(id, category, limit_cents)
        .map_err(|e| e.to_string())
}

/// Deletes a monthly category budget.
#[tauri::command]
pub fn delete_budget(state: State<ManagedState>, budget_id: String) -> Result<(), String> {
    let mut ctx = state.0.lock().map_err(|_| "Estado interno bloqueado.")?;
    let device_id = ctx.device_id.clone();
    let mut svc = FinanceService::new(&mut ctx.db, &device_id);
    svc.delete_budget(&budget_id).map_err(|e| e.to_string())
}
