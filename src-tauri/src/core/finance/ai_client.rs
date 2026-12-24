//! Real OpenAI-compatible AI client for `Consultas` supporting OpenAI, OpenRouter,
//! and Custom endpoints (including local servers such as Ollama or LM Studio).
//!
//! ## Architectural Boundary
//! All API keys stay strictly inside Rust (`SecretStore`) and are never exposed to the
//! React WebView. This module builds a compact, grounded financial snapshot from SQLite
//! records and calls `{endpoint}/chat/completions` over `reqwest` (`rustls-tls`).

use crate::core::domain::{
    format_brl_cents, to_month_key, AiSettings, FinanceAccount, FinanceBudget, FinanceTransaction,
    TransactionStatus, TransactionType,
};
use crate::core::error::{CoreError, CoreResult};
use crate::core::finance::calculations::{
    compute_budget_statuses_for_months, compute_card_invoice_summary,
    compute_cash_account_overview, compute_cash_flow_projection, compute_spending_concentration,
    CardInvoiceStatus,
};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::HashMap;
use std::time::Duration;

/// Single chat turn sent between the UI and the Rust AI command.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AiChatMessage {
    /// Either `"user"` or `"assistant"`.
    pub role: String,
    pub content: String,
}

/// Structured reply returned to the React frontend after calling the AI provider.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AiQueryResponse {
    pub answer: String,
    pub model: String,
    pub provider: String,
    pub total_tokens: Option<u64>,
}

/// Formats integer cents into BRL with an optional explicit `+` prefix for positive values.
fn format_brl(cents: i64, signed: bool) -> String {
    let base = format_brl_cents(cents);
    if signed && cents > 0 {
        format!("+{base}")
    } else {
        base
    }
}

/// Normalizes any base or full endpoint into an OpenAI-compatible `/chat/completions` URL.
pub fn resolve_chat_completions_url(endpoint: &str) -> CoreResult<String> {
    let trimmed = endpoint.trim().trim_end_matches('/');
    if trimmed.is_empty() {
        return Err(CoreError::Validation(
            "Configure o Endpoint do provedor de IA em Configurações.".into(),
        ));
    }
    if !(trimmed.starts_with("http://") || trimmed.starts_with("https://")) {
        return Err(CoreError::Validation(
            "O Endpoint de IA deve começar com http:// ou https://.".into(),
        ));
    }
    if trimmed.ends_with("/chat/completions") {
        Ok(trimmed.to_string())
    } else {
        Ok(format!("{trimmed}/chat/completions"))
    }
}

/// Returns `true` when the endpoint targets a local machine (e.g. Ollama / LM Studio),
/// where an API key is typically optional.
pub fn is_local_endpoint(endpoint: &str) -> bool {
    let lower = endpoint.trim().to_lowercase();
    lower.contains("://localhost")
        || lower.contains("://127.0.0.1")
        || lower.contains("://[::1]")
        || lower.contains("://0.0.0.0")
        || lower.contains(".local")
}

/// Builds a concise, grounded Brazilian Portuguese financial context prompt so the LLM
/// answers strictly from the user's real local ledger numbers without inventing figures.
pub fn build_financial_context_prompt(
    month_key: &str,
    reference_month: &str,
    display_name: Option<&str>,
    accounts: &[FinanceAccount],
    expanded: &[FinanceTransaction],
    budgets: &[FinanceBudget],
) -> String {
    let acc_map: HashMap<&str, &FinanceAccount> =
        accounts.iter().map(|a| (a.id.as_str(), a)).collect();

    let overviews: Vec<_> = accounts
        .iter()
        .filter(|a| !a.kind.is_card())
        .map(|a| compute_cash_account_overview(a, expanded, month_key, reference_month))
        .collect();
    let card_summaries: Vec<_> = accounts
        .iter()
        .filter(|a| a.kind.is_card())
        .map(|c| compute_card_invoice_summary(c, expanded, month_key))
        .collect();

    let available_cents: i64 = overviews.iter().map(|o| o.current_balance_cents).sum();
    let projected_cash: i64 = overviews.iter().map(|o| o.projected_balance_cents).sum();
    let open_cards: i64 = card_summaries.iter().map(|c| c.remaining_cents).sum();
    let cumulative_unpaid_cards: i64 = card_summaries
        .iter()
        .map(|c| c.cumulative_unpaid_through_period_cents)
        .sum();
    let projected_end = if month_key < reference_month {
        available_cents
    } else {
        projected_cash - cumulative_unpaid_cards
    };

    let month_txs: Vec<FinanceTransaction> = expanded
        .iter()
        .filter(|t| t.tx_type != TransactionType::CardPayment && to_month_key(&t.due_date) == month_key)
        .cloned()
        .collect();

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
    let unpaid: i64 = month_txs
        .iter()
        .filter(|t| t.tx_type == TransactionType::Expense && t.status != TransactionStatus::Paid)
        .map(|t| t.amount_cents)
        .sum();

    let concentration = compute_spending_concentration(&month_txs);
    let budget_statuses =
        compute_budget_statuses_for_months(budgets, &month_txs, &[month_key.to_string()]);
    let projection = compute_cash_flow_projection(expanded, month_key, 4, projected_end);

    let mut out = String::new();
    out.push_str(
        "Você é o analista financeiro do aplicativo Saldo. Responda sempre em português do Brasil, de forma objetiva, clara e direta (sem linguagem floreada ou clichês de IA).\n",
    );
    out.push_str(
        "Use APENAS os dados financeiros reais abaixo. Nunca invente valores, transações ou contas. Formate valores monetários em BRL (R$ 1.234,56).\n\n",
    );
    if let Some(name) = display_name {
        if !name.trim().is_empty() {
            out.push_str(&format!("Usuário: {}\n", name.trim()));
        }
    }
    out.push_str(&format!(
        "Mês em análise: {} (mês atual do sistema: {})\n\n",
        month_key, reference_month
    ));

    out.push_str("=== RESUMO DO MÊS ===\n");
    out.push_str(&format!(
        "- Saldo disponível nas contas: {}\n- Entradas no mês: {}\n- Saídas no mês: {} (pendentes a pagar: {})\n- Faturas de cartão em aberto: {}\n- Resultado líquido do mês: {}\n- Saldo projetado ao fim do mês: {}\n\n",
        format_brl(available_cents, false),
        format_brl(income, true),
        format_brl(-expense, false),
        format_brl(unpaid, false),
        format_brl(open_cards, false),
        format_brl(income - expense, true),
        format_brl(projected_end, false),
    ));

    out.push_str("=== CONTAS BANCÁRIAS ===\n");
    if overviews.is_empty() {
        out.push_str("- Nenhuma conta cadastrada.\n");
    } else {
        for ov in &overviews {
            out.push_str(&format!(
                "- {} ({}): atual {} | entradas {} | saídas {} | projetado {}\n",
                ov.account.name,
                ov.account.kind.label_pt_br(),
                format_brl(ov.current_balance_cents, false),
                format_brl(ov.month_income_cents, true),
                format_brl(-ov.month_expense_cents, false),
                format_brl(ov.projected_balance_cents, false),
            ));
        }
    }

    out.push_str("\n=== CARTÕES DE CRÉDITO ===\n");
    if card_summaries.is_empty() {
        out.push_str("- Nenhum cartão cadastrado.\n");
    } else {
        for cs in &card_summaries {
            let status_pt = match cs.invoice_status {
                CardInvoiceStatus::Empty => "Sem lançamentos",
                CardInvoiceStatus::Open => "Aberta",
                CardInvoiceStatus::Partial => "Parcialmente paga",
                CardInvoiceStatus::Paid => "Paga",
            };
            out.push_str(&format!(
                "- {} (fecha dia {}, vence dia {}): status {} | total fatura {} | pago {} | em aberto {} | disponível {} de {} ({}% uso)\n",
                cs.card.name,
                cs.card.closing_day,
                cs.card.due_day,
                status_pt,
                format_brl(cs.total_charges_cents, false),
                format_brl(cs.paid_cents, false),
                format_brl(cs.remaining_cents, false),
                format_brl(cs.available_limit_cents, false),
                format_brl(cs.card.credit_limit_cents, false),
                (cs.usage_ratio * 100.0).round() as i64,
            ));
        }
    }

    out.push_str("\n=== ORÇAMENTOS / METAS ===\n");
    if budget_statuses.is_empty() {
        out.push_str("- Nenhuma meta mensal cadastrada.\n");
    } else {
        for b in &budget_statuses {
            out.push_str(&format!(
                "- {}: gasto {} de {} ({}% | restante {})\n",
                b.budget.category,
                format_brl(b.spent_cents, false),
                format_brl(b.budget.limit_cents, false),
                b.usage_percent,
                format_brl(b.remaining_cents, false),
            ));
        }
    }

    if !concentration.top_categories.is_empty() {
        out.push_str("\n=== GASTOS POR CATEGORIA ===\n");
        for cat in &concentration.top_categories {
            out.push_str(&format!(
                "- {}: {} ({:.1}%, {} lanç.)\n",
                cat.category,
                format_brl(cat.total_cents, false),
                cat.percent,
                cat.count,
            ));
        }
    }

    out.push_str("\n=== PROJEÇÃO 4 MESES ===\n");
    for p in &projection {
        out.push_str(&format!(
            "- {}: entradas {} | saídas {} | fixos {} | líquido {} | saldo final {}\n",
            p.month_key,
            format_brl(p.income_cents, true),
            format_brl(-p.expense_cents, false),
            format_brl(-p.fixed_cents, false),
            format_brl(p.net_cents, true),
            format_brl(p.end_balance_cents, false),
        ));
    }

    out.push_str("\n=== LANÇAMENTOS DO MÊS ===\n");
    if month_txs.is_empty() {
        out.push_str("- Nenhum lançamento neste mês.\n");
    } else {
        const MAX_ROWS: usize = 120;
        for tx in month_txs.iter().take(MAX_ROWS) {
            let method = acc_map
                .get(tx.account_id.as_str())
                .map(|a| a.name.as_str())
                .unwrap_or("Conta");
            let kind_tag = match tx.tx_type {
                TransactionType::Income => "RECEITA",
                TransactionType::Expense => "DESPESA",
                TransactionType::Transfer => "TRANSFERÊNCIA",
                TransactionType::CardPayment => "PAG.FATURA",
            };
            let st_tag = match tx.status {
                TransactionStatus::Paid => "pago",
                TransactionStatus::Pending => "pendente",
                TransactionStatus::Planned => "previsto",
            };
            let extra = if tx.installment_count > 1 {
                format!(" [{}/{}]", tx.installment_number, tx.installment_count)
            } else if tx.series_id.is_some() || tx.recurrence == "monthly" {
                " [mensal]".to_string()
            } else {
                String::new()
            };
            out.push_str(&format!(
                "- {} (venc {}) | {} | {} | {} | {} | {} | {}{}\n",
                tx.date,
                tx.due_date,
                kind_tag,
                st_tag,
                tx.name,
                tx.category,
                method,
                format_brl(tx.amount_cents, false),
                extra,
            ));
        }
        if month_txs.len() > MAX_ROWS {
            out.push_str(&format!(
                "... e mais {} lançamentos omitidos para concisão.\n",
                month_txs.len() - MAX_ROWS
            ));
        }
    }

    out
}

/// Extracts plain text content from an OpenAI-compatible `choices[0].message.content` JSON field.
pub fn extract_assistant_content(payload: &Value) -> CoreResult<AiQueryResponse> {
    let choice = payload
        .get("choices")
        .and_then(|c| c.as_array())
        .and_then(|arr| arr.first())
        .ok_or_else(|| {
            CoreError::Validation(
                "O provedor de IA retornou uma resposta sem conteúdo utilizável.".into(),
            )
        })?;

    let content_val = choice
        .get("message")
        .and_then(|m| m.get("content"))
        .ok_or_else(|| {
            CoreError::Validation("Resposta do provedor de IA sem campo message.content.".into())
        })?;

    let answer = if let Some(s) = content_val.as_str() {
        s.trim().to_string()
    } else if let Some(parts) = content_val.as_array() {
        parts
            .iter()
            .filter_map(|p| p.get("text").and_then(|t| t.as_str()))
            .collect::<Vec<_>>()
            .join("\n")
            .trim()
            .to_string()
    } else {
        String::new()
    };

    if answer.is_empty() {
        return Err(CoreError::Validation(
            "O modelo de IA retornou uma resposta vazia.".into(),
        ));
    }

    let model = payload
        .get("model")
        .and_then(|m| m.as_str())
        .unwrap_or_default()
        .to_string();
    let total_tokens = payload
        .get("usage")
        .and_then(|u| u.get("total_tokens"))
        .and_then(|t| t.as_u64());

    Ok(AiQueryResponse {
        answer,
        model,
        provider: String::new(),
        total_tokens,
    })
}

/// Executes a live chat completion call against OpenAI, OpenRouter, or any Custom
/// OpenAI-compatible endpoint using the user's locally stored credentials.
pub async fn query_ai_provider(
    settings: &AiSettings,
    api_key: Option<&str>,
    system_prompt: String,
    messages: &[AiChatMessage],
) -> CoreResult<AiQueryResponse> {
    let url = resolve_chat_completions_url(&settings.endpoint)?;
    let model = settings.model.trim();
    if model.is_empty() {
        return Err(CoreError::Validation(
            "Informe o nome do Modelo em Configurações → Provedor de Consultas / IA.".into(),
        ));
    }

    let key = api_key.map(str::trim).filter(|k| !k.is_empty());
    if key.is_none() && !is_local_endpoint(&settings.endpoint) {
        return Err(CoreError::Validation(
            "API Key não configurada. Acesse Configurações → Provedor de Consultas / IA para adicionar sua chave da OpenAI, OpenRouter ou endpoint customizado.".into(),
        ));
    }

    let mut api_messages: Vec<Value> = Vec::with_capacity(messages.len() + 1);
    api_messages.push(json!({ "role": "system", "content": system_prompt }));
    for msg in messages {
        let role = if msg.role == "assistant" {
            "assistant"
        } else {
            "user"
        };
        let text = msg.content.trim();
        if !text.is_empty() {
            api_messages.push(json!({ "role": role, "content": text }));
        }
    }
    if api_messages.len() < 2 {
        return Err(CoreError::Validation(
            "Digite uma pergunta para consultar a IA.".into(),
        ));
    }

    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(45))
        .build()
        .map_err(|e| CoreError::Network(format!("Falha ao iniciar cliente HTTP: {e}")))?;

    let mut req = client
        .post(&url)
        .header("Content-Type", "application/json")
        .json(&json!({
            "model": model,
            "messages": api_messages,
            "temperature": 0.2,
        }));

    if let Some(secret) = key {
        req = req.header("Authorization", format!("Bearer {secret}"));
    }

    // OpenRouter recommends identifying headers for attribution and rate-limit clarity.
    if settings.provider == "openrouter" || url.to_lowercase().contains("openrouter.ai") {
        req = req
            .header("HTTP-Referer", "https://saldo.local")
            .header("X-Title", "Saldo");
    }

    let resp = req.send().await.map_err(|e| {
        if e.is_timeout() {
            CoreError::Network(
                "Tempo esgotado ao aguardar resposta do provedor de IA (45s).".into(),
            )
        } else {
            CoreError::Network(format!(
                "Não foi possível conectar ao provedor de IA ({url}): {e}"
            ))
        }
    })?;

    let status = resp.status();
    let body_text = resp
        .text()
        .await
        .map_err(|e| CoreError::Network(format!("Falha ao ler resposta da IA: {e}")))?;

    if !status.is_success() {
        let provider_detail = serde_json::from_str::<Value>(&body_text)
            .ok()
            .and_then(|v| {
                v.get("error")
                    .and_then(|e| e.get("message").and_then(|m| m.as_str()).or_else(|| e.as_str()))
                    .map(String::from)
            })
            .unwrap_or_else(|| body_text.chars().take(240).collect());

        let friendly = match status.as_u16() {
            401 | 403 => format!("Credencial rejeitada pelo provedor de IA (HTTP {status}). Verifique sua API Key em Configurações. Detalhe: {provider_detail}"),
            402 => format!("Saldo ou créditos insuficientes no provedor de IA (HTTP 402). Detalhe: {provider_detail}"),
            404 => format!("Endpoint ou modelo '{model}' não encontrado (HTTP 404). Verifique Endpoint e Modelo em Configurações. Detalhe: {provider_detail}"),
            429 => format!("Limite de requisições atingido no provedor de IA (HTTP 429). Aguarde um instante e tente novamente. Detalhe: {provider_detail}"),
            _ => format!("Erro do provedor de IA (HTTP {status}): {provider_detail}"),
        };
        return Err(CoreError::Network(friendly));
    }

    let payload: Value = serde_json::from_str(&body_text)
        .map_err(|e| CoreError::Network(format!("Resposta JSON inválida do provedor de IA: {e}")))?;

    let mut parsed = extract_assistant_content(&payload)?;
    if parsed.model.is_empty() {
        parsed.model = model.to_string();
    }
    parsed.provider = settings.provider.clone();
    Ok(parsed)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn resolves_openai_openrouter_and_custom_urls() {
        assert_eq!(
            resolve_chat_completions_url("https://api.openai.com/v1").unwrap(),
            "https://api.openai.com/v1/chat/completions"
        );
        assert_eq!(
            resolve_chat_completions_url("https://openrouter.ai/api/v1/").unwrap(),
            "https://openrouter.ai/api/v1/chat/completions"
        );
        assert_eq!(
            resolve_chat_completions_url("http://localhost:11434/v1/chat/completions").unwrap(),
            "http://localhost:11434/v1/chat/completions"
        );
        assert!(resolve_chat_completions_url("not-a-url").is_err());
    }

    #[test]
    fn identifies_local_vs_remote_endpoints() {
        assert!(is_local_endpoint("http://localhost:11434/v1"));
        assert!(is_local_endpoint("http://127.0.0.1:1234/v1"));
        assert!(!is_local_endpoint("https://api.openai.com/v1"));
        assert!(!is_local_endpoint("https://openrouter.ai/api/v1"));
    }

    #[test]
    fn extracts_string_and_multipart_assistant_content() {
        let simple = json!({
            "model": "gpt-4.1-mini",
            "choices": [{ "message": { "content": "Seus gastos em Alimentação somam R$ 645,90." } }],
            "usage": { "total_tokens": 312 }
        });
        let res = extract_assistant_content(&simple).unwrap();
        assert_eq!(res.answer, "Seus gastos em Alimentação somam R$ 645,90.");
        assert_eq!(res.total_tokens, Some(312));

        let parts = json!({
            "model": "anthropic/claude-3.5-sonnet",
            "choices": [{
                "message": {
                    "content": [
                        { "type": "text", "text": "Linha 1" },
                        { "type": "text", "text": "Linha 2" }
                    ]
                }
            }]
        });
        let res2 = extract_assistant_content(&parts).unwrap();
        assert_eq!(res2.answer, "Linha 1\nLinha 2");
    }
}
