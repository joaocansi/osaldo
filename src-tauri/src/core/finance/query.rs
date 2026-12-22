//! Local deterministic financial query engine (`Consultas`).
//!
//! Answers common Brazilian Portuguese financial questions immediately from local data
//! with zero external network dependency — and acts as the ground-truth summary when
//! the user optionally configures an AI provider.

use crate::core::domain::{
    format_brl_cents, strip_diacritics, to_month_key, FinanceAccount, FinanceBudget,
    FinanceTransaction, TransactionStatus, TransactionType, FINANCE_CATEGORIES,
};
use crate::core::finance::calculations::{
    compute_budget_statuses_for_months, compute_card_invoice_summary,
    compute_cash_account_overview, compute_spending_concentration,
};
use serde::{Deserialize, Serialize};

/// Structured response returned to the `Consultas` desk on Desktop and Mobile.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct QueryAnswer {
    pub title: String,
    pub lines: Vec<String>,
}

/// Evaluates a natural-language Portuguese query over the active month's financial state.
pub fn answer_local_query(
    prompt: &str,
    month_key: &str,
    reference_month_key: &str,
    accounts: &[FinanceAccount],
    transactions: &[FinanceTransaction],
    budgets: &[FinanceBudget],
) -> QueryAnswer {
    let norm = strip_diacritics(&prompt.trim().to_lowercase());
    let month_txs: Vec<FinanceTransaction> = transactions
        .iter()
        .filter(|t| {
            t.tx_type != TransactionType::CardPayment && to_month_key(&t.due_date) == month_key
        })
        .cloned()
        .collect();

    // 1. Check if the user asked about a specific category (e.g., "quanto gastei em alimentação?").
    for &cat in FINANCE_CATEGORIES {
        let cat_norm = strip_diacritics(&cat.to_lowercase());
        if norm.contains(&cat_norm) {
            let matching: Vec<&FinanceTransaction> = month_txs
                .iter()
                .filter(|t| t.category == cat && t.tx_type == TransactionType::Expense)
                .collect();
            let total: i64 = matching.iter().map(|t| t.amount_cents).sum();
            let mut lines = vec![format!(
                "{}: {} ({} lançamento{}) em {}.",
                cat,
                format_brl_cents(total),
                matching.len(),
                if matching.len() == 1 { "" } else { "s" },
                month_key
            )];
            for tx in matching.iter().take(5) {
                lines.push(format!(
                    "• {} ({}) — {}",
                    tx.name,
                    tx.date,
                    format_brl_cents(tx.amount_cents)
                ));
            }
            return QueryAnswer {
                title: format!("Resumo de {cat} · {month_key}"),
                lines,
            };
        }
    }

    // 2. Credit card invoice inquiry.
    if norm.contains("fatura") || norm.contains("cartao") || norm.contains("limite") {
        let cards: Vec<&FinanceAccount> = accounts.iter().filter(|a| a.kind.is_card()).collect();
        if cards.is_empty() {
            return QueryAnswer {
                title: format!("Cartões · {month_key}"),
                lines: vec!["Nenhum cartão cadastrado.".into()],
            };
        }
        let mut lines = Vec::new();
        for card in cards {
            let s = compute_card_invoice_summary(card, transactions, month_key);
            lines.push(format!(
                "• {}: fatura {} · pago {} · em aberto {} · disponível {}",
                card.name,
                format_brl_cents(s.total_charges_cents),
                format_brl_cents(s.paid_cents),
                format_brl_cents(s.remaining_cents),
                format_brl_cents(s.available_limit_cents),
            ));
        }
        return QueryAnswer {
            title: format!("Situação dos Cartões · {month_key}"),
            lines,
        };
    }

    // 3. Budget / goals inquiry.
    if norm.contains("meta") || norm.contains("orcamento") {
        let statuses =
            compute_budget_statuses_for_months(budgets, &month_txs, &[month_key.to_string()]);
        if statuses.is_empty() {
            return QueryAnswer {
                title: format!("Orçamentos · {month_key}"),
                lines: vec!["Nenhuma meta mensal cadastrada.".into()],
            };
        }
        let lines = statuses
            .into_iter()
            .map(|b| {
                format!(
                    "• {}: {} de {} ({}%) — restante {}",
                    b.budget.category,
                    format_brl_cents(b.spent_cents),
                    format_brl_cents(b.budget.limit_cents),
                    b.usage_percent,
                    format_brl_cents(b.remaining_cents)
                )
            })
            .collect();
        return QueryAnswer {
            title: format!("Orçamentos · {month_key}"),
            lines,
        };
    }

    // 4. Default executive summary (balances, pending bills, projected end of month, top category).
    let cash_accounts: Vec<&FinanceAccount> =
        accounts.iter().filter(|a| !a.kind.is_card()).collect();
    let available: i64 = cash_accounts
        .iter()
        .map(|a| {
            compute_cash_account_overview(a, transactions, month_key, reference_month_key)
                .current_balance_cents
        })
        .sum();
    let projected_cash: i64 = cash_accounts
        .iter()
        .map(|a| {
            compute_cash_account_overview(a, transactions, month_key, reference_month_key)
                .projected_balance_cents
        })
        .sum();
    let open_cards: i64 = accounts
        .iter()
        .filter(|a| a.kind.is_card())
        .map(|c| {
            compute_card_invoice_summary(c, transactions, month_key)
                .cumulative_unpaid_through_period_cents
        })
        .sum();
    let income: i64 = month_txs
        .iter()
        .filter(|t| t.tx_type == TransactionType::Income)
        .map(|t| t.amount_cents)
        .sum();
    let expense: i64 = month_txs
        .iter()
        .filter(|t| t.tx_type == TransactionType::Expense)
        .map(|t| t.amount_cents)
        .sum();
    let pending_count = month_txs
        .iter()
        .filter(|t| t.status != TransactionStatus::Paid && t.tx_type == TransactionType::Expense)
        .count();

    let conc = compute_spending_concentration(&month_txs);
    let mut lines = vec![
        format!(
            "Saldo disponível: {}  |  Projetado fim do mês: {}",
            format_brl_cents(available),
            format_brl_cents(projected_cash - open_cards)
        ),
        format!(
            "Entradas: +{}  |  Saídas: -{}  |  Resultado: {}",
            format_brl_cents(income),
            format_brl_cents(expense),
            format_brl_cents(income - expense)
        ),
        format!(
            "Faturas em aberto: {}  |  Despesas pendentes no mês: {}",
            format_brl_cents(open_cards),
            pending_count
        ),
    ];
    if let Some(top) = conc.top_categories.first() {
        lines.push(format!(
            "Maior categoria de gasto: {} ({} · {:.1}%).",
            top.category,
            format_brl_cents(top.total_cents),
            top.percent
        ));
    }

    QueryAnswer {
        title: format!("Panorama Financeiro · {month_key}"),
        lines,
    }
}
