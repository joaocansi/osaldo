//! Infinite monthly recurrence projection engine.
//!
//! Instead of pre-generating dozens of duplicate rows when a user creates a monthly bill
//! (like rent or internet), Saldo stores a single [`FinanceRecurrence`] rule plus the
//! initial transaction. Whenever any month or range is queried, this module projects
//! virtual occurrences (`projected: true`) on the fly, skipping months that were already
//! materialized (e.g., edited or marked paid) or explicitly deleted (`excluded_months`).

use crate::core::domain::{
    add_months_to_key, clamp_date_in_month, to_month_key, FinanceRecurrence, FinanceTransaction,
    TransactionStatus, TransactionType, VectorClock,
};
use serde::{Deserialize, Serialize};
use std::collections::HashSet;

/// Safety cap preventing accidental infinite loops when projecting far into the future (20 years).
const MAX_CUMULATIVE_EXPANSION_MONTHS: usize = 240;

/// Template JSON stored inside `FinanceRecurrence.transaction_template_json`.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RecurrenceTemplate {
    pub name: String,
    pub category: String,
    pub amount_cents: i64,
    #[serde(rename = "type")]
    pub tx_type: TransactionType,
    pub account_id: String,
    #[serde(default)]
    pub target_account_id: Option<String>,
    #[serde(default)]
    pub notes: String,
    pub day_of_month: u32,
    pub due_day_of_month: u32,
    /// Optional list of `YYYY-MM` keys skipped because the user deleted a single occurrence (`OnlyThis`).
    #[serde(default)]
    pub excluded_months: Vec<String>,
}

/// Builds a virtual (not yet persisted) occurrence for `month_key`.
fn build_projected_occurrence(
    rule: &FinanceRecurrence,
    tpl: &RecurrenceTemplate,
    month_key: &str,
) -> FinanceTransaction {
    FinanceTransaction {
        id: format!("proj_{}_{}", rule.id, month_key),
        name: tpl.name.clone(),
        category: tpl.category.clone(),
        amount_cents: tpl.amount_cents,
        date: clamp_date_in_month(month_key, tpl.day_of_month),
        due_date: clamp_date_in_month(month_key, tpl.due_day_of_month),
        tx_type: tpl.tx_type,
        account_id: tpl.account_id.clone(),
        target_account_id: tpl.target_account_id.clone(),
        status: TransactionStatus::Planned,
        notes: tpl.notes.clone(),
        recurrence: "monthly".to_string(),
        series_id: Some(rule.id.clone()),
        installment_group_id: None,
        installment_number: 1,
        installment_count: 1,
        projected: true,
        updated_at: rule.updated_at,
        deleted_at: None,
        origin_device_id: rule.origin_device_id.clone(),
        vector_clock: VectorClock::new(),
    }
}

/// Indexes `(series_id, YYYY-MM)` pairs that already have a real database transaction.
fn index_materialized(transactions: &[FinanceTransaction]) -> HashSet<String> {
    let mut keys = HashSet::new();
    for tx in transactions {
        if let Some(ref series_id) = tx.series_id {
            keys.insert(format!("{}:{}", series_id, to_month_key(&tx.due_date)));
        }
    }
    keys
}

/// Expands all active monthly recurrences across `[start_month_key .. start_month_key + months - 1]`.
pub fn expand_transactions_with_recurrences(
    transactions: &[FinanceTransaction],
    recurrences: &[FinanceRecurrence],
    start_month_key: &str,
    months: usize,
) -> Vec<FinanceTransaction> {
    let span = months.max(1);
    let target_months: Vec<String> = (0..span)
        .map(|offset| add_months_to_key(start_month_key, offset as i32))
        .collect();

    let materialized = index_materialized(transactions);
    let mut result = transactions.to_vec();

    for rule in recurrences {
        if rule.status != "active" || rule.deleted_at.is_some() {
            continue;
        }
        let Ok(tpl) = serde_json::from_str::<RecurrenceTemplate>(&rule.transaction_template_json)
        else {
            continue;
        };

        let start_month = to_month_key(&rule.starts_on);
        let end_month = rule.ends_on.as_deref().map(to_month_key);
        let excluded: HashSet<&str> = tpl.excluded_months.iter().map(String::as_str).collect();

        for mk in &target_months {
            if mk.as_str() < start_month.as_str() {
                continue;
            }
            if let Some(ref em) = end_month {
                if mk.as_str() > em.as_str() {
                    continue;
                }
            }
            if excluded.contains(mk.as_str()) {
                continue;
            }
            if materialized.contains(&format!("{}:{}", rule.id, mk)) {
                continue;
            }
            result.push(build_projected_occurrence(rule, &tpl, mk));
        }
    }

    result
}

/// Expands ALL virtual occurrences from each rule's `starts_on` month up through `through_month_key`.
///
/// Used by cumulative month-aware balances and multi-month projections so navigating
/// months into the future accurately reflects every intervening month's recurring cash flows.
pub fn expand_transactions_through_month(
    transactions: &[FinanceTransaction],
    recurrences: &[FinanceRecurrence],
    through_month_key: &str,
) -> Vec<FinanceTransaction> {
    let materialized = index_materialized(transactions);
    let mut result = transactions.to_vec();

    for rule in recurrences {
        if rule.status != "active" || rule.deleted_at.is_some() {
            continue;
        }
        let Ok(tpl) = serde_json::from_str::<RecurrenceTemplate>(&rule.transaction_template_json)
        else {
            continue;
        };

        let start_month = to_month_key(&rule.starts_on);
        if through_month_key < start_month.as_str() {
            continue;
        }
        let end_month = match rule.ends_on.as_deref().map(to_month_key) {
            Some(em) if em.as_str() < through_month_key => em,
            _ => through_month_key.to_string(),
        };
        let excluded: HashSet<&str> = tpl.excluded_months.iter().map(String::as_str).collect();

        let mut cursor = start_month;
        for _ in 0..MAX_CUMULATIVE_EXPANSION_MONTHS {
            if cursor.as_str() > end_month.as_str() {
                break;
            }
            if !excluded.contains(cursor.as_str())
                && !materialized.contains(&format!("{}:{}", rule.id, cursor))
            {
                result.push(build_projected_occurrence(rule, &tpl, &cursor));
            }
            cursor = add_months_to_key(&cursor, 1);
        }
    }

    result
}
