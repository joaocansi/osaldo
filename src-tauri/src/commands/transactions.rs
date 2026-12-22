//! Transaction, credit card invoice payment, and voice-entry IPC commands.

use crate::state::ManagedState;
use crate::core::domain::{EditScope, FinanceTransaction};
use crate::core::finance::{
    parse_voice_transcript, CreateTransactionInput, FinanceService, PayCardInvoiceInput,
    UpdateTransactionPatch, VoiceEntryDraft,
};
use tauri::State;

/// Creates a single, infinite recurring, or installment transaction.
#[tauri::command]
pub fn create_transaction(
    state: State<ManagedState>,
    input: CreateTransactionInput,
) -> Result<Vec<FinanceTransaction>, String> {
    let mut ctx = state.0.lock().map_err(|_| "Estado interno bloqueado.")?;
    let device_id = ctx.device_id.clone();
    let mut svc = FinanceService::new(&mut ctx.db, &device_id);
    svc.create_transactions(input).map_err(|e| e.to_string())
}

/// Updates an existing or virtual projected transaction with scope (`onlyThis` / `thisAndFuture`).
#[tauri::command]
pub fn update_transaction(
    state: State<ManagedState>,
    target: FinanceTransaction,
    patch: UpdateTransactionPatch,
    scope: EditScope,
) -> Result<(), String> {
    let mut ctx = state.0.lock().map_err(|_| "Estado interno bloqueado.")?;
    let device_id = ctx.device_id.clone();
    let mut svc = FinanceService::new(&mut ctx.db, &device_id);
    svc.update_transaction(&target, patch, scope)
        .map_err(|e| e.to_string())
}

/// Deletes an existing or virtual projected transaction with scope (`onlyThis` / `thisAndFuture`).
#[tauri::command]
pub fn delete_transaction(
    state: State<ManagedState>,
    target: FinanceTransaction,
    scope: EditScope,
) -> Result<(), String> {
    let mut ctx = state.0.lock().map_err(|_| "Estado interno bloqueado.")?;
    let device_id = ctx.device_id.clone();
    let mut svc = FinanceService::new(&mut ctx.db, &device_id);
    svc.delete_transaction(&target, scope)
        .map_err(|e| e.to_string())
}

/// Toggles paid/pending status (auto-materializing virtual recurring occurrences).
#[tauri::command]
pub fn toggle_transaction_paid(
    state: State<ManagedState>,
    target: FinanceTransaction,
) -> Result<(), String> {
    let mut ctx = state.0.lock().map_err(|_| "Estado interno bloqueado.")?;
    let device_id = ctx.device_id.clone();
    let mut svc = FinanceService::new(&mut ctx.db, &device_id);
    svc.toggle_transaction_paid(&target)
        .map_err(|e| e.to_string())
}

/// Pays a credit card invoice partially or in full.
#[tauri::command]
pub fn pay_card_invoice(
    state: State<ManagedState>,
    input: PayCardInvoiceInput,
) -> Result<FinanceTransaction, String> {
    let mut ctx = state.0.lock().map_err(|_| "Estado interno bloqueado.")?;
    let device_id = ctx.device_id.clone();
    let mut svc = FinanceService::new(&mut ctx.db, &device_id);
    svc.pay_card_invoice(input).map_err(|e| e.to_string())
}

/// Parses a spoken PT-BR voice transcript into a structured pre-filled transaction draft.
#[tauri::command]
pub fn parse_voice_entry(
    state: State<ManagedState>,
    transcript: String,
) -> Result<VoiceEntryDraft, String> {
    let ctx = state.0.lock().map_err(|_| "Estado interno bloqueado.")?;
    let accounts = ctx.db.list_accounts(false).map_err(|e| e.to_string())?;
    Ok(parse_voice_transcript(&transcript, &accounts))
}
