//! Transaction and credit card invoice payment IPC commands.

use crate::state::ManagedState;
use crate::core::domain::{EditScope, FinanceTransaction};
use crate::core::finance::{
    CreateTransactionInput, FinanceService, PayCardInvoiceInput, UpdateTransactionPatch,
};
use tauri::State;

/// Creates a single, infinite recurring, or installment transaction off the UI thread.
#[tauri::command]
pub async fn create_transaction(
    state: State<'_, ManagedState>,
    input: CreateTransactionInput,
) -> Result<Vec<FinanceTransaction>, String> {
    state
        .run_blocking(move |ctx| {
            let device_id = ctx.device_id.clone();
            let mut svc = FinanceService::new(&mut ctx.db, &device_id);
            let created = svc.create_transactions(input).map_err(|e| e.to_string())?;
            ctx.mark_sync_dirty();
            Ok(created)
        })
        .await
}

/// Updates an existing or virtual projected transaction with scope (`onlyThis` / `thisAndFuture`).
#[tauri::command]
pub async fn update_transaction(
    state: State<'_, ManagedState>,
    target: FinanceTransaction,
    patch: UpdateTransactionPatch,
    scope: EditScope,
) -> Result<(), String> {
    state
        .run_blocking(move |ctx| {
            let device_id = ctx.device_id.clone();
            let mut svc = FinanceService::new(&mut ctx.db, &device_id);
            svc.update_transaction(&target, patch, scope)
                .map_err(|e| e.to_string())?;
            ctx.mark_sync_dirty();
            Ok(())
        })
        .await
}

/// Deletes an existing or virtual projected transaction with scope (`onlyThis` / `thisAndFuture`).
#[tauri::command]
pub async fn delete_transaction(
    state: State<'_, ManagedState>,
    target: FinanceTransaction,
    scope: EditScope,
) -> Result<(), String> {
    state
        .run_blocking(move |ctx| {
            let device_id = ctx.device_id.clone();
            let mut svc = FinanceService::new(&mut ctx.db, &device_id);
            svc.delete_transaction(&target, scope)
                .map_err(|e| e.to_string())?;
            ctx.mark_sync_dirty();
            Ok(())
        })
        .await
}

/// Toggles paid/pending status (auto-materializing virtual recurring occurrences) off the UI thread.
#[tauri::command]
pub async fn toggle_transaction_paid(
    state: State<'_, ManagedState>,
    target: FinanceTransaction,
) -> Result<(), String> {
    state
        .run_blocking(move |ctx| {
            let device_id = ctx.device_id.clone();
            let mut svc = FinanceService::new(&mut ctx.db, &device_id);
            svc.toggle_transaction_paid(&target)
                .map_err(|e| e.to_string())?;
            ctx.mark_sync_dirty();
            Ok(())
        })
        .await
}

/// Pays a credit card invoice partially or in full off the UI thread.
#[tauri::command]
pub async fn pay_card_invoice(
    state: State<'_, ManagedState>,
    input: PayCardInvoiceInput,
) -> Result<FinanceTransaction, String> {
    state
        .run_blocking(move |ctx| {
            let device_id = ctx.device_id.clone();
            let mut svc = FinanceService::new(&mut ctx.db, &device_id);
            let payment = svc.pay_card_invoice(input).map_err(|e| e.to_string())?;
            ctx.mark_sync_dirty();
            Ok(payment)
        })
        .await
}
