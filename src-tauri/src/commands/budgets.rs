//! Monthly category budget IPC commands.

use crate::state::ManagedState;
use crate::core::domain::FinanceBudget;
use crate::core::finance::FinanceService;
use tauri::State;

/// Creates or updates a category spending limit off the UI thread.
#[tauri::command]
pub async fn save_budget(
    state: State<'_, ManagedState>,
    id: Option<String>,
    category: String,
    limit_cents: i64,
) -> Result<FinanceBudget, String> {
    state
        .run_blocking(move |ctx| {
            let device_id = ctx.device_id.clone();
            let mut svc = FinanceService::new(&mut ctx.db, &device_id);
            let saved = svc
                .save_budget(id, category, limit_cents)
                .map_err(|e| e.to_string())?;
            ctx.mark_sync_dirty();
            Ok(saved)
        })
        .await
}

/// Deletes a monthly category budget off the UI thread.
#[tauri::command]
pub async fn delete_budget(
    state: State<'_, ManagedState>,
    budget_id: String,
) -> Result<(), String> {
    state
        .run_blocking(move |ctx| {
            let device_id = ctx.device_id.clone();
            let mut svc = FinanceService::new(&mut ctx.db, &device_id);
            svc.delete_budget(&budget_id).map_err(|e| e.to_string())?;
            ctx.mark_sync_dirty();
            Ok(())
        })
        .await
}
