//! Read-side IPC commands: full hydration, month dashboard computation, multi-month analytics,
//! CSV export, and optional realistic demo dataset seeding.

use crate::secrets::keys;
use crate::state::{ManagedState, SyncStatusDto};
use crate::core::domain::{
    add_months_to_key, current_month_key, to_month_key, AiSettings, AppearanceSettings,
    FinanceAccount, FinanceTransaction, RecurrenceMode, TransactionStatus, TransactionType,
};
use crate::core::finance::{
    compute_analytics_range, compute_budget_statuses_for_months, compute_card_invoice_summary,
    compute_cash_account_overview, compute_cash_flow_projection, compute_running_ledger,
    compute_spending_concentration, expand_transactions_through_month,
    serialize_transactions_to_csv, AnalyticsRangeReport, BudgetStatusItem, CardInvoiceSummary,
    CashAccountOverview, CashFlowProjectionRow, CreateAccountInput, CreateTransactionInput,
    FinanceService, RunningLedgerRow, SpendingConcentration,
};
use crate::core::sync::is_valid_google_client_id;
use serde::Serialize;
use std::collections::HashMap;
use tauri::State;

/// Lightweight hydrated app metadata sent to React on startup and after account/settings changes.
/// Raw transactions, recurrences, and budgets are computed inside Rust (`get_dashboard_view` /
/// `get_analytics_range`) and intentionally omitted here to avoid redundant full-table queries
/// and IPC serialization overhead.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppHydrationDto {
    pub display_name: Option<String>,
    pub accounts: Vec<FinanceAccount>,
    pub appearance: AppearanceSettings,
    pub fixed_view_mode: String,
    pub ai: AiSettings,
    pub ai_has_api_key: bool,
    pub sync: SyncStatusDto,
}

/// Fully computed Classic Ledger view model for a single `month_key` (all math done in Rust!).
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DashboardViewDto {
    pub month_key: String,
    pub available_balance_cents: i64,
    pub month_income_cents: i64,
    pub month_expense_cents: i64,
    pub unpaid_expense_cents: i64,
    pub open_cards_cents: i64,
    pub cards_limit_total_cents: i64,
    pub net_result_cents: i64,
    pub projected_end_of_month_cents: i64,
    pub opening_base_cents: i64,
    pub account_overviews: Vec<CashAccountOverview>,
    pub card_summaries: Vec<CardInvoiceSummary>,
    pub ledger_rows: Vec<RunningLedgerRow>,
    /// All expanded transactions belonging to `month_key` (including card invoice payments),
    /// unfiltered by `selected_account_id`, used for individual Account and Card detail views.
    pub month_transactions: Vec<FinanceTransaction>,
    pub projection_4m: Vec<CashFlowProjectionRow>,
    pub concentration: SpendingConcentration,
    pub budgets: Vec<BudgetStatusItem>,
    pub fixed_and_installment_rows: Vec<FinanceTransaction>,
}

/// Builds current sync status DTO from `AppContext`.
pub fn build_sync_status(ctx: &crate::state::AppContext) -> SyncStatusDto {
    let creds = ctx
        .secrets
        .get(keys::DRIVE_OAUTH_CREDENTIALS)
        .and_then(|raw| serde_json::from_str::<crate::core::sync::OAuthCredentials>(raw).ok());
    let has_key = ctx.secrets.get(keys::SYNC_KEY_MATERIAL).is_some();
    let connected = creds.is_some() && has_key;
    let account_email = creds.and_then(|c| c.account_email);
    let last_synced_at = ctx.db.get_sync_meta("sync.last_synced_at").ok().flatten();
    let auto_sync = ctx
        .db
        .get_sync_meta("sync.auto_sync")
        .ok()
        .flatten()
        .map(|v| v != "false")
        .unwrap_or(true);
    let conflict_count = ctx.db.list_conflicts().map(|c| c.len()).unwrap_or(0);
    let (client_id, _) = crate::commands::sync::resolve_oauth_client_config();
    let oauth_configured = is_valid_google_client_id(&client_id);

    let status_label = if !connected {
        "Local".to_string()
    } else if ctx.last_sync_error.is_some() {
        "Erro".to_string()
    } else if conflict_count > 0 {
        "Conflito".to_string()
    } else {
        "Sincronizado".to_string()
    };

    SyncStatusDto {
        connected,
        auto_sync,
        account_email,
        last_synced_at,
        oauth_configured,
        status_label,
        conflict_count,
        error: ctx.last_sync_error.clone(),
        data_changed: false,
    }
}

/// Returns lightweight app metadata (accounts, preferences, AI config, and sync status)
/// asynchronously on Tokio's blocking pool so the UI thread is never stalled.
#[tauri::command]
pub async fn hydrate_app(state: State<'_, ManagedState>) -> Result<AppHydrationDto, String> {
    state
        .run_blocking(|ctx| {
            let accounts = ctx.db.list_accounts(false).map_err(|e| e.to_string())?;

            let display_name = ctx
                .db
                .get_preference("profile.display_name")
                .ok()
                .flatten()
                .and_then(|p| serde_json::from_str::<String>(&p.value_json).ok());
            let appearance = ctx
                .db
                .get_preference("appearance.settings")
                .ok()
                .flatten()
                .and_then(|p| serde_json::from_str::<AppearanceSettings>(&p.value_json).ok())
                .unwrap_or_default();
            let fixed_view_mode = ctx
                .db
                .get_preference("ui.fixed_view_mode")
                .ok()
                .flatten()
                .and_then(|p| serde_json::from_str::<String>(&p.value_json).ok())
                .filter(|v| v == "calendar" || v == "list")
                .unwrap_or_else(|| "list".to_string());
            let ai = ctx
                .db
                .get_preference("ai.settings")
                .ok()
                .flatten()
                .and_then(|p| serde_json::from_str::<AiSettings>(&p.value_json).ok())
                .unwrap_or_default();

            Ok(AppHydrationDto {
                display_name,
                accounts,
                appearance,
                fixed_view_mode,
                ai,
                ai_has_api_key: ctx.secrets.get(keys::AI_API_KEY).is_some(),
                sync: build_sync_status(ctx),
            })
        })
        .await
}

/// Computes the complete Classic Ledger dashboard view for `month_key` in Rust off the UI thread.
#[tauri::command]
pub async fn get_dashboard_view(
    state: State<'_, ManagedState>,
    month_key: String,
    selected_account_id: Option<String>,
) -> Result<DashboardViewDto, String> {
    state
        .run_blocking(move |ctx| {
            let accounts = ctx.db.list_accounts(false).map_err(|e| e.to_string())?;
            let raw_txs = ctx.db.list_transactions(false).map_err(|e| e.to_string())?;
            let recurrences = ctx.db.list_recurrences(false).map_err(|e| e.to_string())?;
            let budgets = ctx.db.list_budgets(false).map_err(|e| e.to_string())?;

            let reference_month = current_month_key();
            let projection_horizon = add_months_to_key(&month_key, 3);
            let expanded =
                expand_transactions_through_month(&raw_txs, &recurrences, &projection_horizon);

            // 1. Cash account overviews (month-aware & cumulative across future months).
            let account_overviews: Vec<CashAccountOverview> = accounts
                .iter()
                .filter(|a| !a.kind.is_card())
                .map(|a| compute_cash_account_overview(a, &expanded, &month_key, &reference_month))
                .collect();

            let available_balance_cents: i64 = account_overviews
                .iter()
                .map(|o| o.current_balance_cents)
                .sum();
            let opening_base_cents: i64 = match selected_account_id.as_deref() {
                Some(acc_id) => account_overviews
                    .iter()
                    .find(|o| o.account.id == acc_id)
                    .map(|o| o.opening_balance_cents)
                    .unwrap_or(0),
                None => account_overviews
                    .iter()
                    .map(|o| o.opening_balance_cents)
                    .sum(),
            };
            let projected_cash_cents: i64 = account_overviews
                .iter()
                .map(|o| o.projected_balance_cents)
                .sum();

            // 2. Credit card invoice summaries (status: empty/open/partial/paid + payment history).
            let card_summaries: Vec<CardInvoiceSummary> = accounts
                .iter()
                .filter(|a| a.kind.is_card())
                .map(|c| compute_card_invoice_summary(c, &expanded, &month_key))
                .collect();

            let open_cards_cents: i64 = card_summaries.iter().map(|s| s.remaining_cents).sum();
            let cumulative_unpaid_cards_cents: i64 = card_summaries
                .iter()
                .map(|s| s.cumulative_unpaid_through_period_cents)
                .sum();
            let cards_limit_total_cents: i64 = card_summaries
                .iter()
                .map(|s| s.card.credit_limit_cents)
                .sum();

            let projected_end_of_month_cents = if month_key < reference_month {
                available_balance_cents
            } else {
                projected_cash_cents - cumulative_unpaid_cards_cents
            };

            // Unfiltered monthly transactions (including card payments) for individual account statements.
            let mut month_transactions: Vec<FinanceTransaction> = expanded
                .iter()
                .filter(|tx| {
                    let mk = to_month_key(if tx.tx_type == TransactionType::CardPayment {
                        &tx.date
                    } else {
                        &tx.due_date
                    });
                    mk == month_key
                })
                .cloned()
                .collect();
            month_transactions.sort_by(|a, b| a.date.cmp(&b.date).then(a.id.cmp(&b.id)));

            // 3. Active month ledger transactions (optionally filtered to a single account/card).
            let month_txs: Vec<FinanceTransaction> = month_transactions
                .iter()
                .filter(|tx| {
                    if let Some(ref acc_id) = selected_account_id {
                        tx.account_id == *acc_id
                            || tx.target_account_id.as_deref() == Some(acc_id.as_str())
                    } else {
                        tx.tx_type != TransactionType::CardPayment
                    }
                })
                .cloned()
                .collect();

            let all_month_txs: Vec<FinanceTransaction> = expanded
                .iter()
                .filter(|tx| {
                    tx.tx_type != TransactionType::CardPayment
                        && to_month_key(&tx.due_date) == month_key
                })
                .cloned()
                .collect();

            let month_income_cents: i64 = all_month_txs
                .iter()
                .filter(|t| t.tx_type == TransactionType::Income)
                .map(|t| t.amount_cents)
                .sum();
            let month_expense_cents: i64 = all_month_txs
                .iter()
                .filter(|t| t.tx_type == TransactionType::Expense)
                .map(|t| t.amount_cents)
                .sum();
            let unpaid_expense_cents: i64 = all_month_txs
                .iter()
                .filter(|t| {
                    t.tx_type == TransactionType::Expense && t.status != TransactionStatus::Paid
                })
                .map(|t| t.amount_cents)
                .sum();

            let ledger_rows = compute_running_ledger(
                &month_txs,
                opening_base_cents,
                selected_account_id.as_deref(),
            );
            let projection_4m = compute_cash_flow_projection(
                &expanded,
                &month_key,
                4,
                projected_end_of_month_cents,
            );
            let concentration = compute_spending_concentration(&all_month_txs);
            let budget_statuses = compute_budget_statuses_for_months(
                &budgets,
                &all_month_txs,
                std::slice::from_ref(&month_key),
            );

            let fixed_and_installment_rows: Vec<FinanceTransaction> = all_month_txs
                .into_iter()
                .filter(|t| {
                    t.series_id.is_some()
                        || t.recurrence == "monthly"
                        || t.installment_count > 1
                })
                .collect();

            Ok(DashboardViewDto {
                month_key,
                available_balance_cents,
                month_income_cents,
                month_expense_cents,
                unpaid_expense_cents,
                open_cards_cents,
                cards_limit_total_cents,
                net_result_cents: month_income_cents - month_expense_cents,
                projected_end_of_month_cents,
                opening_base_cents,
                account_overviews,
                card_summaries,
                ledger_rows,
                month_transactions,
                projection_4m,
                concentration,
                budgets: budget_statuses,
                fixed_and_installment_rows,
            })
        })
        .await
}

/// Computes multi-month Analytics & Budgets report (`1M`, `3M`, `6M`, `12M`, or Custom range) off the UI thread.
#[tauri::command]
pub async fn get_analytics_range(
    state: State<'_, ManagedState>,
    start_month: String,
    end_month: String,
) -> Result<AnalyticsRangeReport, String> {
    state
        .run_blocking(move |ctx| {
            let raw_txs = ctx.db.list_transactions(false).map_err(|e| e.to_string())?;
            let recurrences = ctx.db.list_recurrences(false).map_err(|e| e.to_string())?;
            let budgets = ctx.db.list_budgets(false).map_err(|e| e.to_string())?;

            let expanded = expand_transactions_through_month(&raw_txs, &recurrences, &end_month);
            Ok(compute_analytics_range(
                &expanded,
                &budgets,
                &start_month,
                &end_month,
            ))
        })
        .await
}

/// Exports the active month's ledger transactions to Brazilian semicolon-delimited CSV off the UI thread.
#[tauri::command]
pub async fn export_csv(
    state: State<'_, ManagedState>,
    month_key: String,
) -> Result<String, String> {
    state
        .run_blocking(move |ctx| {
            let accounts = ctx.db.list_accounts(false).map_err(|e| e.to_string())?;
            let raw_txs = ctx.db.list_transactions(false).map_err(|e| e.to_string())?;
            let recurrences = ctx.db.list_recurrences(false).map_err(|e| e.to_string())?;

            let expanded = expand_transactions_through_month(&raw_txs, &recurrences, &month_key);
            let month_txs: Vec<FinanceTransaction> = expanded
                .into_iter()
                .filter(|t| to_month_key(&t.due_date) == month_key)
                .collect();
            let names: HashMap<String, String> =
                accounts.into_iter().map(|a| (a.id, a.name)).collect();
            Ok(serialize_transactions_to_csv(&month_txs, &names))
        })
        .await
}

/// Seeds realistic Brazilian financial sample data when the user starts from an empty database.
#[tauri::command]
pub async fn seed_demo_data(state: State<'_, ManagedState>) -> Result<(), String> {
    state
        .run_blocking(|ctx| {
            if !ctx
                .db
                .list_accounts(false)
                .map_err(|e| e.to_string())?
                .is_empty()
            {
                return Ok(());
            }

            let mk = current_month_key();
            let device_id = ctx.device_id.clone();
            let mut svc = FinanceService::new(&mut ctx.db, &device_id);

            let itau = svc
                .save_account(CreateAccountInput {
                    id: None,
                    name: "Itaú".into(),
                    kind: "account".into(),
                    opening_balance_cents: 485_000,
                    credit_limit_cents: 0,
                    closing_day: 1,
                    due_day: 10,
                    card_brand: None,
                    last_four_digits: None,
                    card_style: None,
                })
                .map_err(|e| e.to_string())?;

            let nubank = svc
                .save_account(CreateAccountInput {
                    id: None,
                    name: "Nubank".into(),
                    kind: "digital".into(),
                    opening_balance_cents: 215_000,
                    credit_limit_cents: 0,
                    closing_day: 1,
                    due_day: 10,
                    card_brand: None,
                    last_four_digits: None,
                    card_style: None,
                })
                .map_err(|e| e.to_string())?;

            let _carteira = svc
                .save_account(CreateAccountInput {
                    id: None,
                    name: "Carteira".into(),
                    kind: "cash".into(),
                    opening_balance_cents: 35_000,
                    credit_limit_cents: 0,
                    closing_day: 1,
                    due_day: 10,
                    card_brand: None,
                    last_four_digits: None,
                    card_style: None,
                })
                .map_err(|e| e.to_string())?;

            let black = svc
                .save_account(CreateAccountInput {
                    id: None,
                    name: "Itaú Black".into(),
                    kind: "card".into(),
                    opening_balance_cents: 0,
                    credit_limit_cents: 1_500_000,
                    closing_day: 25,
                    due_day: 5,
                    card_brand: Some(crate::core::domain::CardBrand::Mastercard),
                    last_four_digits: Some("4821".into()),
                    card_style: None,
                })
                .map_err(|e| e.to_string())?;

            let _ultra = svc
                .save_account(CreateAccountInput {
                    id: None,
                    name: "Nubank Ultravioleta".into(),
                    kind: "card".into(),
                    opening_balance_cents: 0,
                    credit_limit_cents: 800_000,
                    closing_day: 18,
                    due_day: 25,
                    card_brand: Some(crate::core::domain::CardBrand::Mastercard),
                    last_four_digits: Some("9012".into()),
                    card_style: None,
                })
                .map_err(|e| e.to_string())?;

            let samples = vec![
                CreateTransactionInput {
                    name: "Salário Mensal".into(),
                    category: "Salário".into(),
                    amount_cents: 950_000,
                    date: format!("{mk}-05"),
                    due_date: Some(format!("{mk}-05")),
                    tx_type: TransactionType::Income,
                    account_id: itau.id.clone(),
                    target_account_id: None,
                    status: Some(TransactionStatus::Paid),
                    notes: "".into(),
                    mode: RecurrenceMode::Recurring,
                    installment_count: None,
                },
                CreateTransactionInput {
                    name: "Supermercado Pão de Açúcar".into(),
                    category: "Alimentação".into(),
                    amount_cents: 64_590,
                    date: format!("{mk}-08"),
                    due_date: Some(format!("{mk}-08")),
                    tx_type: TransactionType::Expense,
                    account_id: black.id.clone(),
                    target_account_id: None,
                    status: Some(TransactionStatus::Pending),
                    notes: "".into(),
                    mode: RecurrenceMode::Single,
                    installment_count: None,
                },
                CreateTransactionInput {
                    name: "Aluguel Apartamento".into(),
                    category: "Moradia".into(),
                    amount_cents: 240_000,
                    date: format!("{mk}-10"),
                    due_date: Some(format!("{mk}-10")),
                    tx_type: TransactionType::Expense,
                    account_id: itau.id,
                    target_account_id: None,
                    status: Some(TransactionStatus::Pending),
                    notes: "".into(),
                    mode: RecurrenceMode::Recurring,
                    installment_count: None,
                },
                CreateTransactionInput {
                    name: "MacBook Air".into(),
                    category: "Compras".into(),
                    amount_cents: 85_000,
                    date: format!("{mk}-12"),
                    due_date: Some(format!("{mk}-12")),
                    tx_type: TransactionType::Expense,
                    account_id: black.id,
                    target_account_id: None,
                    status: Some(TransactionStatus::Pending),
                    notes: "".into(),
                    mode: RecurrenceMode::Installment,
                    installment_count: Some(10),
                },
                CreateTransactionInput {
                    name: "Uber Aeroporto".into(),
                    category: "Transporte".into(),
                    amount_cents: 7_850,
                    date: format!("{mk}-14"),
                    due_date: Some(format!("{mk}-14")),
                    tx_type: TransactionType::Expense,
                    account_id: nubank.id.clone(),
                    target_account_id: None,
                    status: Some(TransactionStatus::Paid),
                    notes: "".into(),
                    mode: RecurrenceMode::Single,
                    installment_count: None,
                },
                CreateTransactionInput {
                    name: "Internet Fibra".into(),
                    category: "Assinaturas".into(),
                    amount_cents: 14_990,
                    date: format!("{mk}-20"),
                    due_date: Some(format!("{mk}-20")),
                    tx_type: TransactionType::Expense,
                    account_id: nubank.id,
                    target_account_id: None,
                    status: Some(TransactionStatus::Pending),
                    notes: "".into(),
                    mode: RecurrenceMode::Recurring,
                    installment_count: None,
                },
            ];
            for item in samples {
                svc.create_transactions(item).map_err(|e| e.to_string())?;
            }

            svc.save_budget(None, "Moradia".into(), 250_000)
                .map_err(|e| e.to_string())?;
            svc.save_budget(None, "Alimentação".into(), 120_000)
                .map_err(|e| e.to_string())?;
            svc.save_budget(None, "Compras".into(), 80_000)
                .map_err(|e| e.to_string())?;

            ctx.mark_sync_dirty();
            Ok(())
        })
        .await
}
