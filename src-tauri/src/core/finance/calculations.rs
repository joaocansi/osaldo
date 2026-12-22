//! Deterministic financial calculations for Classic Ledger views.
//!
//! Every function here is **pure** (takes slices `&[T]`, returns computed structs with no I/O),
//! making financial invariants effortless to test and 100% consistent across Desktop and Mobile.

use crate::core::domain::{
    add_months_to_key, clamp_date_in_month, format_short_date_br, month_keys_between,
    to_month_key, FinanceAccount, FinanceBudget, FinanceTransaction, TransactionStatus,
    TransactionType,
};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashMap};

/// Month-aware cash balance and projection summary for a non-card account.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CashAccountOverview {
    pub account: FinanceAccount,
    pub opening_balance_cents: i64,
    pub current_balance_cents: i64,
    pub month_income_cents: i64,
    pub month_expense_cents: i64,
    pub month_net_delta_cents: i64,
    pub planned_inflow_cents: i64,
    pub planned_outflow_cents: i64,
    pub projected_balance_cents: i64,
}

/// Payment status of a credit card invoice in a billing period.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum CardInvoiceStatus {
    Empty,
    Open,
    Partial,
    Paid,
}

/// Complete billing summary for a credit card in a given `YYYY-MM` period.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CardInvoiceSummary {
    pub card: FinanceAccount,
    pub period: String,
    pub total_charges_cents: i64,
    pub paid_cents: i64,
    pub remaining_cents: i64,
    pub invoice_status: CardInvoiceStatus,
    pub charges: Vec<FinanceTransaction>,
    pub payments: Vec<FinanceTransaction>,
    pub cumulative_unpaid_through_period_cents: i64,
    pub available_limit_cents: i64,
    pub usage_ratio: f64,
}

/// Result of pre-validating an invoice payment against a source cash account.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InvoicePaymentValidation {
    pub is_valid: bool,
    pub error: Option<String>,
    pub requires_negative_balance_confirmation: bool,
    pub resulting_balance_cents: i64,
}

/// Single row in the Ledger Register (`Razão`) annotated with running cumulative balance.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RunningLedgerRow {
    pub tx: FinanceTransaction,
    pub running_balance_cents: i64,
}

/// One month inside the multi-month Cash-Flow Projection table.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CashFlowProjectionRow {
    pub month_key: String,
    pub income_cents: i64,
    pub expense_cents: i64,
    pub fixed_cents: i64,
    pub net_cents: i64,
    pub end_balance_cents: i64,
}

/// One bucket (days 1-10, 11-20, 21-31) inside Spending Concentration analysis.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConcentrationBucket {
    pub label: String,
    pub count: usize,
    pub total_cents: i64,
    pub percent: f64,
}

/// Aggregated spending share for a category.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CategoryBreakdownItem {
    pub category: String,
    pub count: usize,
    pub total_cents: i64,
    pub percent: f64,
}

/// Monthly spending concentration across periods of the month plus ranked categories.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SpendingConcentration {
    pub total_expense_cents: i64,
    pub buckets: Vec<ConcentrationBucket>,
    pub top_categories: Vec<CategoryBreakdownItem>,
}

/// Budget status threshold for a single category in a month.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum BudgetThresholdStatus {
    Ok,
    Warning,
    Exceeded,
}

/// Budget consumption progress for a category.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BudgetStatusItem {
    pub budget: FinanceBudget,
    pub spent_cents: i64,
    pub remaining_cents: i64,
    pub usage_percent: i64,
    pub status: BudgetThresholdStatus,
}

/// Multi-month range analytics summary (supports 1M, 3M, 6M, 12M, and Custom ranges).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AnalyticsRangeReport {
    pub start_month: String,
    pub end_month: String,
    pub month_count: usize,
    pub total_income_cents: i64,
    pub total_expense_cents: i64,
    pub net_cents: i64,
    pub fixed_expense_cents: i64,
    pub installment_expense_cents: i64,
    pub variable_expense_cents: i64,
    pub monthly_series: Vec<MonthlyRangePoint>,
    pub concentration: SpendingConcentration,
    pub budgets: Vec<BudgetStatusItem>,
}

/// Per-month data point inside [`AnalyticsRangeReport`].
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MonthlyRangePoint {
    pub month_key: String,
    pub income_cents: i64,
    pub expense_cents: i64,
    pub net_cents: i64,
}

/// Computes settled cash balance for a non-card account, optionally capped at `through_month_key`.
pub fn compute_cash_account_balance_cents(
    account: &FinanceAccount,
    transactions: &[FinanceTransaction],
    through_month_key: Option<&str>,
) -> i64 {
    let mut balance = account.opening_balance_cents;
    for tx in transactions {
        if tx.status != TransactionStatus::Paid {
            continue;
        }
        if let Some(limit_mk) = through_month_key {
            let tx_month = to_month_key(if tx.tx_type == TransactionType::CardPayment {
                &tx.date
            } else {
                &tx.due_date
            });
            if tx_month.as_str() > limit_mk {
                continue;
            }
        }
        match tx.tx_type {
            TransactionType::Income if tx.account_id == account.id => balance += tx.amount_cents,
            TransactionType::Expense | TransactionType::CardPayment
                if tx.account_id == account.id =>
            {
                balance -= tx.amount_cents
            }
            TransactionType::Transfer => {
                if tx.account_id == account.id {
                    balance -= tx.amount_cents;
                }
                if tx.target_account_id.as_deref() == Some(account.id.as_str()) {
                    balance += tx.amount_cents;
                }
            }
            _ => {}
        }
    }
    balance
}

/// Computes month-aware balance and cumulative end-of-month projection for a cash account.
///
/// When `month_key` is in the future relative to `reference_month_key`, unpaid inflows/outflows
/// from intervening months are carried forward so navigating months updates projected balances.
pub fn compute_cash_account_overview(
    account: &FinanceAccount,
    transactions: &[FinanceTransaction],
    month_key: &str,
    reference_month_key: &str,
) -> CashAccountOverview {
    let prev_month_key = add_months_to_key(month_key, -1);
    let settled_through = compute_cash_account_balance_cents(account, transactions, Some(month_key));
    let settled_before =
        compute_cash_account_balance_cents(account, transactions, Some(&prev_month_key));

    let mut month_income_cents = 0i64;
    let mut month_expense_cents = 0i64;
    let mut planned_inflow_cents = 0i64;
    let mut planned_outflow_cents = 0i64;
    let mut prior_unpaid_delta_cents = 0i64;

    for tx in transactions {
        let tx_month = to_month_key(if tx.tx_type == TransactionType::CardPayment {
            &tx.date
        } else {
            &tx.due_date
        });
        if tx_month.as_str() > month_key {
            continue;
        }

        let is_paid = tx.status == TransactionStatus::Paid;
        let mut signed_delta = 0i64;

        match tx.tx_type {
            TransactionType::Income if tx.account_id == account.id => {
                signed_delta = tx.amount_cents;
                if tx_month == month_key {
                    month_income_cents += tx.amount_cents;
                    if !is_paid {
                        planned_inflow_cents += tx.amount_cents;
                    }
                }
            }
            TransactionType::Expense | TransactionType::CardPayment
                if tx.account_id == account.id =>
            {
                signed_delta = -tx.amount_cents;
                if tx_month == month_key {
                    month_expense_cents += tx.amount_cents;
                    if !is_paid {
                        planned_outflow_cents += tx.amount_cents;
                    }
                }
            }
            TransactionType::Transfer => {
                if tx.account_id == account.id {
                    signed_delta -= tx.amount_cents;
                    if tx_month == month_key && !is_paid {
                        planned_outflow_cents += tx.amount_cents;
                    }
                }
                if tx.target_account_id.as_deref() == Some(account.id.as_str()) {
                    signed_delta += tx.amount_cents;
                    if tx_month == month_key && !is_paid {
                        planned_inflow_cents += tx.amount_cents;
                    }
                }
            }
            _ => {}
        }

        if !is_paid && tx_month.as_str() < month_key && month_key >= reference_month_key {
            prior_unpaid_delta_cents += signed_delta;
        }
    }

    let is_past = month_key < reference_month_key;
    let opening_balance_cents = if is_past {
        settled_before
    } else {
        settled_before + prior_unpaid_delta_cents
    };
    let current_balance_cents = if is_past {
        settled_through
    } else {
        settled_through + prior_unpaid_delta_cents
    };
    let projected_balance_cents = if is_past {
        settled_through
    } else {
        current_balance_cents + planned_inflow_cents - planned_outflow_cents
    };

    CashAccountOverview {
        account: account.clone(),
        opening_balance_cents,
        current_balance_cents,
        month_income_cents,
        month_expense_cents,
        month_net_delta_cents: month_income_cents - month_expense_cents,
        planned_inflow_cents,
        planned_outflow_cents,
        projected_balance_cents,
    }
}

/// Resolves the credit card invoice due date (`YYYY-MM-DD`) for a purchase on `purchase_date_iso`.
pub fn resolve_card_invoice_due_date(
    purchase_date_iso: &str,
    closing_day: u32,
    due_day: u32,
) -> String {
    let day = purchase_date_iso
        .split('-')
        .nth(2)
        .and_then(|d| d.parse::<u32>().ok())
        .unwrap_or(1);
    let cycle_offset = if day >= closing_day { 1 } else { 0 };
    let due_offset = if due_day < closing_day {
        cycle_offset + 1
    } else {
        cycle_offset
    };
    let target_month = add_months_to_key(&to_month_key(purchase_date_iso), due_offset);
    clamp_date_in_month(&target_month, due_day)
}

/// Computes credit card invoice totals, payment status (`empty`/`open`/`partial`/`paid`),
/// payment history, cumulative unpaid through `period`, and available credit limit.
pub fn compute_card_invoice_summary(
    card: &FinanceAccount,
    transactions: &[FinanceTransaction],
    period: &str,
) -> CardInvoiceSummary {
    let mut total_charges_cents = 0i64;
    let mut paid_cents = 0i64;
    let mut all_open_charges_cents = 0i64;
    let mut all_paid_cents = 0i64;
    let mut charges = Vec::new();
    let mut payments = Vec::new();
    let mut charges_by_period: HashMap<String, i64> = HashMap::new();
    let mut paid_by_period: HashMap<String, i64> = HashMap::new();

    for tx in transactions {
        if tx.tx_type == TransactionType::Expense && tx.account_id == card.id {
            let tx_period = to_month_key(&tx.due_date);
            all_open_charges_cents += tx.amount_cents;
            if tx_period == period {
                total_charges_cents += tx.amount_cents;
                charges.push(tx.clone());
            }
            if tx_period.as_str() <= period {
                *charges_by_period.entry(tx_period).or_insert(0) += tx.amount_cents;
            }
        } else if tx.tx_type == TransactionType::CardPayment
            && tx.target_account_id.as_deref() == Some(card.id.as_str())
        {
            let tx_period = to_month_key(&tx.due_date);
            all_paid_cents += tx.amount_cents;
            if tx_period == period {
                paid_cents += tx.amount_cents;
                payments.push(tx.clone());
            }
            if tx_period.as_str() <= period {
                *paid_by_period.entry(tx_period).or_insert(0) += tx.amount_cents;
            }
        }
    }

    charges.sort_by(|a, b| a.date.cmp(&b.date));
    payments.sort_by(|a, b| a.date.cmp(&b.date));

    let mut cumulative_unpaid_through_period_cents = 0i64;
    for (p_key, charged) in &charges_by_period {
        let p_paid = *paid_by_period.get(p_key).unwrap_or(&0);
        cumulative_unpaid_through_period_cents += (charged - p_paid).max(0);
    }

    let remaining_cents = (total_charges_cents - paid_cents).max(0);
    let invoice_status = if total_charges_cents == 0 && paid_cents == 0 {
        CardInvoiceStatus::Empty
    } else if remaining_cents == 0 {
        CardInvoiceStatus::Paid
    } else if paid_cents > 0 {
        CardInvoiceStatus::Partial
    } else {
        CardInvoiceStatus::Open
    };

    let total_used_cents = (all_open_charges_cents - all_paid_cents).max(0);
    let available_limit_cents = card.credit_limit_cents - total_used_cents;
    let usage_ratio = if card.credit_limit_cents > 0 {
        total_used_cents as f64 / card.credit_limit_cents as f64
    } else {
        0.0
    };

    CardInvoiceSummary {
        card: card.clone(),
        period: period.to_string(),
        total_charges_cents,
        paid_cents,
        remaining_cents,
        invoice_status,
        charges,
        payments,
        cumulative_unpaid_through_period_cents,
        available_limit_cents,
        usage_ratio,
    }
}

/// Validates a credit card invoice payment and checks whether the source account goes negative.
pub fn validate_invoice_payment(
    source_account: Option<&FinanceAccount>,
    amount_cents: i64,
    transactions: &[FinanceTransaction],
) -> InvoicePaymentValidation {
    let Some(source) = source_account.filter(|a| !a.kind.is_card()) else {
        return InvoicePaymentValidation {
            is_valid: false,
            error: Some("Selecione uma conta de origem válida.".into()),
            requires_negative_balance_confirmation: false,
            resulting_balance_cents: 0,
        };
    };
    if amount_cents <= 0 {
        return InvoicePaymentValidation {
            is_valid: false,
            error: Some("Informe um valor de pagamento maior que zero.".into()),
            requires_negative_balance_confirmation: false,
            resulting_balance_cents: 0,
        };
    }

    let current = compute_cash_account_balance_cents(source, transactions, None);
    let resulting_balance_cents = current - amount_cents;
    InvoicePaymentValidation {
        is_valid: true,
        error: None,
        requires_negative_balance_confirmation: resulting_balance_cents < 0,
        resulting_balance_cents,
    }
}

/// Computes cumulative running balance rows for the Ledger Register (`Razão`).
pub fn compute_running_ledger(
    transactions: &[FinanceTransaction],
    opening_base_cents: i64,
    selected_account_id: Option<&str>,
) -> Vec<RunningLedgerRow> {
    let mut running = opening_base_cents;
    transactions
        .iter()
        .map(|tx| {
            match tx.tx_type {
                TransactionType::Income => running += tx.amount_cents,
                TransactionType::Expense | TransactionType::CardPayment => {
                    running -= tx.amount_cents
                }
                TransactionType::Transfer => {
                    if let Some(acc_id) = selected_account_id {
                        if tx.target_account_id.as_deref() == Some(acc_id) {
                            running += tx.amount_cents;
                        }
                        if tx.account_id == acc_id {
                            running -= tx.amount_cents;
                        }
                    }
                }
            }
            RunningLedgerRow {
                tx: tx.clone(),
                running_balance_cents: running,
            }
        })
        .collect()
}

/// Computes N-month cash-flow projection anchored at month 0's end-of-month projected balance.
pub fn compute_cash_flow_projection(
    transactions: &[FinanceTransaction],
    start_month_key: &str,
    months: usize,
    projected_month0_balance_cents: i64,
) -> Vec<CashFlowProjectionRow> {
    let mut cumulative = projected_month0_balance_cents;
    let mut rows = Vec::with_capacity(months);

    for i in 0..months {
        let mk = add_months_to_key(start_month_key, i as i32);
        let mut income_cents = 0i64;
        let mut expense_cents = 0i64;
        let mut fixed_cents = 0i64;

        for tx in transactions {
            if tx.tx_type == TransactionType::CardPayment || to_month_key(&tx.due_date) != mk {
                continue;
            }
            match tx.tx_type {
                TransactionType::Income => income_cents += tx.amount_cents,
                TransactionType::Expense => {
                    expense_cents += tx.amount_cents;
                    if tx.series_id.is_some() || tx.installment_count > 1 {
                        fixed_cents += tx.amount_cents;
                    }
                }
                _ => {}
            }
        }

        let net_cents = income_cents - expense_cents;
        cumulative = if i == 0 {
            projected_month0_balance_cents
        } else {
            cumulative + net_cents
        };
        rows.push(CashFlowProjectionRow {
            month_key: mk,
            income_cents,
            expense_cents,
            fixed_cents,
            net_cents,
            end_balance_cents: cumulative,
        });
    }
    rows
}

/// Computes spending concentration across days 1–10, 11–20, 21–31 plus category breakdown.
pub fn compute_spending_concentration(transactions: &[FinanceTransaction]) -> SpendingConcentration {
    let expenses: Vec<&FinanceTransaction> = transactions
        .iter()
        .filter(|t| t.tx_type == TransactionType::Expense)
        .collect();

    let total_expense_cents: i64 = expenses.iter().map(|t| t.amount_cents).sum();
    let mut counts = [0usize; 3];
    let mut totals = [0i64; 3];
    let mut cat_map: BTreeMap<String, (usize, i64)> = BTreeMap::new();

    for tx in expenses {
        let day = tx
            .date
            .split('-')
            .nth(2)
            .and_then(|d| d.parse::<u32>().ok())
            .unwrap_or(1);
        let idx = if day <= 10 {
            0
        } else if day <= 20 {
            1
        } else {
            2
        };
        counts[idx] += 1;
        totals[idx] += tx.amount_cents;
        let entry = cat_map.entry(tx.category.clone()).or_insert((0, 0));
        entry.0 += 1;
        entry.1 += tx.amount_cents;
    }

    let pct = |val: i64| -> f64 {
        if total_expense_cents > 0 {
            (val as f64 / total_expense_cents as f64) * 100.0
        } else {
            0.0
        }
    };

    let mut top_categories: Vec<CategoryBreakdownItem> = cat_map
        .into_iter()
        .map(|(category, (count, total_cents))| CategoryBreakdownItem {
            category,
            count,
            total_cents,
            percent: pct(total_cents),
        })
        .collect();
    top_categories.sort_by(|a, b| b.total_cents.cmp(&a.total_cents));

    SpendingConcentration {
        total_expense_cents,
        buckets: vec![
            ConcentrationBucket {
                label: "Início do mês (dias 1–10)".to_string(),
                count: counts[0],
                total_cents: totals[0],
                percent: pct(totals[0]),
            },
            ConcentrationBucket {
                label: "Meio do mês (dias 11–20)".to_string(),
                count: counts[1],
                total_cents: totals[1],
                percent: pct(totals[1]),
            },
            ConcentrationBucket {
                label: "Final do mês (dias 21–31)".to_string(),
                count: counts[2],
                total_cents: totals[2],
                percent: pct(totals[2]),
            },
        ],
        top_categories,
    }
}

/// Computes category budget progress (`ok`, `warning` >= 80%, `exceeded` > 100%) across one or more months.
pub fn compute_budget_statuses_for_months(
    budgets: &[FinanceBudget],
    transactions: &[FinanceTransaction],
    months: &[String],
) -> Vec<BudgetStatusItem> {
    let month_count = months.len().max(1) as i64;
    let mut spent_by_cat: HashMap<&str, i64> = HashMap::new();

    for tx in transactions {
        if tx.tx_type == TransactionType::Expense {
            let mk = to_month_key(&tx.due_date);
            if months.iter().any(|m| m == &mk) {
                *spent_by_cat.entry(tx.category.as_str()).or_insert(0) += tx.amount_cents;
            }
        }
    }

    budgets
        .iter()
        .map(|budget| {
            let scaled_limit = budget.limit_cents * month_count;
            let spent_cents = *spent_by_cat.get(budget.category.as_str()).unwrap_or(&0);
            let remaining_cents = scaled_limit - spent_cents;
            let usage_percent = if scaled_limit > 0 {
                ((spent_cents as f64 / scaled_limit as f64) * 100.0).round() as i64
            } else {
                0
            };
            let status = if remaining_cents < 0 {
                BudgetThresholdStatus::Exceeded
            } else if usage_percent >= 80 {
                BudgetThresholdStatus::Warning
            } else {
                BudgetThresholdStatus::Ok
            };
            let mut scaled_budget = budget.clone();
            scaled_budget.limit_cents = scaled_limit;
            BudgetStatusItem {
                budget: scaled_budget,
                spent_cents,
                remaining_cents,
                usage_percent,
                status,
            }
        })
        .collect()
}

/// Computes a full multi-month Analytics & Budgets report covering `[start_month ..= end_month]`.
///
/// Powers the `1M | 3M | 6M | 12M | Personalizado` range selector across Desktop and Mobile!
pub fn compute_analytics_range(
    transactions: &[FinanceTransaction],
    budgets: &[FinanceBudget],
    start_month: &str,
    end_month: &str,
) -> AnalyticsRangeReport {
    let months = month_keys_between(start_month, end_month);
    let mut in_range = Vec::new();
    let mut total_income_cents = 0i64;
    let mut total_expense_cents = 0i64;
    let mut fixed_expense_cents = 0i64;
    let mut installment_expense_cents = 0i64;
    let mut variable_expense_cents = 0i64;
    let mut per_month: BTreeMap<String, (i64, i64)> =
        months.iter().map(|m| (m.clone(), (0, 0))).collect();

    for tx in transactions {
        if tx.tx_type == TransactionType::CardPayment || tx.tx_type == TransactionType::Transfer {
            continue;
        }
        let mk = to_month_key(&tx.due_date);
        let Some(entry) = per_month.get_mut(&mk) else {
            continue;
        };
        in_range.push(tx.clone());
        match tx.tx_type {
            TransactionType::Income => {
                total_income_cents += tx.amount_cents;
                entry.0 += tx.amount_cents;
            }
            TransactionType::Expense => {
                total_expense_cents += tx.amount_cents;
                entry.1 += tx.amount_cents;
                if tx.series_id.is_some() || tx.recurrence == "monthly" {
                    fixed_expense_cents += tx.amount_cents;
                } else if tx.installment_count > 1 {
                    installment_expense_cents += tx.amount_cents;
                } else {
                    variable_expense_cents += tx.amount_cents;
                }
            }
            _ => {}
        }
    }

    let monthly_series = per_month
        .into_iter()
        .map(|(month_key, (income_cents, expense_cents))| MonthlyRangePoint {
            month_key,
            income_cents,
            expense_cents,
            net_cents: income_cents - expense_cents,
        })
        .collect();

    AnalyticsRangeReport {
        start_month: start_month.to_string(),
        end_month: end_month.to_string(),
        month_count: months.len(),
        total_income_cents,
        total_expense_cents,
        net_cents: total_income_cents - total_expense_cents,
        fixed_expense_cents,
        installment_expense_cents,
        variable_expense_cents,
        monthly_series,
        concentration: compute_spending_concentration(&in_range),
        budgets: compute_budget_statuses_for_months(budgets, &in_range, &months),
    }
}

/// Serializes ledger transactions to Brazilian semicolon-delimited CSV (`meio` column for clarity).
pub fn serialize_transactions_to_csv(
    transactions: &[FinanceTransaction],
    account_names: &HashMap<String, String>,
) -> String {
    let mut lines = Vec::with_capacity(transactions.len() + 1);
    lines.push("data;vencimento;status;descricao;categoria;meio;tipo;valor".to_string());
    for tx in transactions {
        let method = account_names
            .get(&tx.account_id)
            .map(String::as_str)
            .unwrap_or(&tx.account_id);
        let val = format!("{:.2}", tx.amount_cents as f64 / 100.0);
        lines.push(format!(
            "{};{};{};{};{};{};{};{}",
            format_short_date_br(&tx.date),
            format_short_date_br(&tx.due_date),
            tx.status.as_str(),
            tx.name.replace(';', ","),
            tx.category,
            method.replace(';', ","),
            tx.tx_type.as_str(),
            val
        ));
    }
    lines.join("\n")
}
