//! AI-powered multi-action voice interpreter for Saldo.
//!
//! Translates a spoken Brazilian Portuguese transcript into one or more strongly-typed
//! financial actions (`CreateTransaction`, `CreateAccount`, `CreateCard`, `CreateBudget`)
//! by querying the user's configured OpenAI-compatible AI provider, with a deterministic
//! local fallback when no AI provider is configured.
//!
//! ## Architectural Boundary
//! This module lives in pure Rust (`src-tauri/src/core/`) with zero `tauri` dependency.
//! All money values are normalized into integer cents (`i64`) and validated before being
//! returned to the React review queue (`1/N` confirm / deny flow).

use crate::core::domain::{
    strip_diacritics, today_iso, AccountKind, AiSettings, FinanceAccount, RecurrenceMode,
    TransactionStatus, TransactionType, FINANCE_CATEGORIES,
};
use crate::core::error::{CoreError, CoreResult};
use crate::core::finance::ai_client::{
    is_local_endpoint, query_ai_provider, resolve_chat_completions_url, AiChatMessage,
};
use crate::core::finance::voice_parser::parse_voice_transcript;
use serde::{Deserialize, Serialize};
use serde_json::Value;

/// Single proposed action returned by the AI interpreter for explicit user confirmation.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum AiProposedAction {
    /// Creates a single, recurring, or installment ledger entry (expense, income, or transfer).
    #[serde(rename_all = "camelCase")]
    CreateTransaction {
        name: String,
        category: String,
        amount_cents: i64,
        date: String,
        #[serde(rename = "type")]
        tx_type: TransactionType,
        account_id: Option<String>,
        account_name: Option<String>,
        target_account_id: Option<String>,
        target_account_name: Option<String>,
        status: TransactionStatus,
        notes: String,
        mode: RecurrenceMode,
        installment_count: u32,
    },
    /// Creates a new cash/bank/digital/savings/investment/benefit account.
    #[serde(rename_all = "camelCase")]
    CreateAccount {
        name: String,
        account_kind: AccountKind,
        opening_balance_cents: i64,
    },
    /// Creates a new credit card account with limit and billing cycle dates.
    #[serde(rename_all = "camelCase")]
    CreateCard {
        name: String,
        credit_limit_cents: i64,
        closing_day: u32,
        due_day: u32,
        last_four_digits: Option<String>,
    },
    /// Creates or updates a monthly spending budget for a category.
    #[serde(rename_all = "camelCase")]
    CreateBudget { category: String, limit_cents: i64 },
}

/// Complete interpretation result delivered to the frontend `1/N` review modal.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AiVoicePlanResponse {
    pub transcript: String,
    pub summary: String,
    pub used_ai: bool,
    pub actions: Vec<AiProposedAction>,
}

/// Returns `true` when the user has enough AI provider configuration to invoke the LLM.
pub fn is_ai_configured(settings: &AiSettings, api_key: Option<&str>) -> bool {
    let has_url = resolve_chat_completions_url(&settings.endpoint).is_ok();
    let has_model = !settings.model.trim().is_empty();
    let has_key = api_key
        .map(str::trim)
        .filter(|k| !k.is_empty())
        .is_some();
    has_url && has_model && (has_key || is_local_endpoint(&settings.endpoint))
}

/// Formats an ISO `YYYY-MM-DD` date together with its Brazilian Portuguese weekday name
/// so relative expressions ("ontem", "sexta passada", "amanhã") resolve accurately.
fn format_today_with_weekday_pt_br(today: &str) -> String {
    if let Ok(d) = chrono::NaiveDate::parse_from_str(today, "%Y-%m-%d") {
        let weekday = match chrono::Datelike::weekday(&d) {
            chrono::Weekday::Mon => "segunda-feira",
            chrono::Weekday::Tue => "terça-feira",
            chrono::Weekday::Wed => "quarta-feira",
            chrono::Weekday::Thu => "quinta-feira",
            chrono::Weekday::Fri => "sexta-feira",
            chrono::Weekday::Sat => "sábado",
            chrono::Weekday::Sun => "domingo",
        };
        return format!("{weekday}, {today}");
    }
    today.to_string()
}

/// Builds the strict JSON-only system prompt grounding the LLM on the user's real accounts,
/// valid categories, current date, and supported multi-action schemas.
pub fn build_voice_actions_system_prompt(accounts: &[FinanceAccount], today: &str) -> String {
    let today_context = format_today_with_weekday_pt_br(today);
    let mut acc_list = String::new();
    if accounts.is_empty() {
        acc_list.push_str("- Nenhuma conta ou cartão cadastrado ainda.\n");
    } else {
        for acc in accounts {
            let kind_tag = if acc.kind.is_card() {
                "CARTÃO"
            } else {
                acc.kind.label_pt_br()
            };
            acc_list.push_str(&format!(
                "- id=\"{}\" | nome=\"{}\" | tipo={}\n",
                acc.id, acc.name, kind_tag
            ));
        }
    }

    let categories = FINANCE_CATEGORIES.join(", ");

    format!(
        r#"Você é o interpretador de comandos por voz do aplicativo financeiro Saldo.
Sua tarefa é converter a transcrição falada em português do Brasil em uma lista JSON de ações financeiras estruturadas para o usuário confirmar uma a uma.

Data de hoje: {today_context} (ISO: {today})
Categorias válidas: [{categories}]

Contas e cartões já cadastrados do usuário:
{acc_list}

Responda APENAS com um único objeto JSON válido (sem explicações antes ou depois, sem markdown) neste formato exato:
{{
  "summary": "Resumo curto em português do que foi entendido",
  "actions": [
    // Um ou mais itens dentre os 4 tipos abaixo, na ordem lógica de execução
    // (ex: criar conta/cartão ANTES de lançar despesa nele):

    // 1) Lançamento (despesa, receita ou transferência)
    {{
      "kind": "createTransaction",
      "name": "Descrição curta e clara",
      "category": "Uma das categorias válidas",
      "amountCents": 8550,
      "date": "YYYY-MM-DD",
      "type": "expense" | "income" | "transfer",
      "accountId": "id da conta existente ou null",
      "accountName": "nome da conta/cartão citado (inclusive se estiver sendo criado neste lote)",
      "targetAccountId": "id da conta destino (apenas se transfer) ou null",
      "targetAccountName": "nome da conta destino (apenas se transfer) ou null",
      "status": "paid" | "pending" | "planned",
      "notes": "",
      "mode": "single" | "recurring" | "installment",
      "installmentCount": 1
    }},

    // 2) Nova conta bancária / carteira / reserva / investimentos / benefícios
    {{
      "kind": "createAccount",
      "name": "Nome da conta",
      "accountKind": "account" | "digital" | "savings" | "investment" | "cash" | "benefit",
      "openingBalanceCents": 100000
    }},

    // 3) Novo cartão de crédito
    {{
      "kind": "createCard",
      "name": "Nome do cartão",
      "creditLimitCents": 500000,
      "closingDay": 25,
      "dueDay": 5,
      "lastFourDigits": "4821" // ou null
    }},

    // 4) Nova meta mensal por categoria
    {{
      "kind": "createBudget",
      "category": "Uma das categorias válidas",
      "limitCents": 120000
    }}
  ]
}}

Regras obrigatórias:
- Todos os valores monetários em `*Cents` DEVEM ser inteiros em centavos (R$ 85,50 = 8550; R$ 5.000 = 500000).
- Se o usuário falar várias ações na mesma frase, gere múltiplos objetos no array `actions` na ordem lógica (criar conta/cartão antes de lançar neles).
- Para referências relativas de data ("ontem", "anteontem", "amanhã", "sexta passada", "dia 15"), calcule a data ISO exata usando "{today_context}" como referência; se não informar data, use "{today}".
- Para cartão sem dia de fechamento/vencimento informado, use closingDay=25 e dueDay=5.
- Para lançamento parcelado em Nx, use mode="installment" e installmentCount=N (2..60); para fixo/mensal, use mode="recurring".
- Para lançamento onde o usuário diz "vou pagar" ou "pendente", use status="pending"; caso contrário, use status="paid".
- Se não houver nenhuma ação financeira compreensível, retorne `actions: []` com explicação no `summary`."#
    )
}

/// Extracts a raw JSON object string from an LLM reply that may include markdown code fences.
fn extract_json_object(raw: &str) -> Option<&str> {
    let trimmed = raw.trim();
    if trimmed.starts_with('{') && trimmed.ends_with('}') {
        return Some(trimmed);
    }
    let start = trimmed.find('{')?;
    let end = trimmed.rfind('}')?;
    if end > start {
        Some(&trimmed[start..=end])
    } else {
        None
    }
}

/// Reads an integer-cent value from a JSON object, gracefully falling back to float BRL keys
/// if a model emits `amount: 85.50` instead of `amountCents: 8550`.
fn parse_cents_field(obj: &Value, cents_key: &str, reais_keys: &[&str]) -> i64 {
    if let Some(v) = obj.get(cents_key) {
        if let Some(i) = v.as_i64() {
            return i.max(0);
        }
        if let Some(f) = v.as_f64() {
            return (f.round() as i64).max(0);
        }
        if let Some(s) = v.as_str() {
            if let Ok(i) = s.trim().parse::<i64>() {
                return i.max(0);
            }
        }
    }
    for key in reais_keys {
        if let Some(v) = obj.get(*key) {
            if let Some(f) = v.as_f64() {
                return ((f * 100.0).round() as i64).max(0);
            }
            if let Some(s) = v.as_str() {
                let norm = s.trim().replace('.', "").replace(',', ".");
                if let Ok(f) = norm.parse::<f64>() {
                    return ((f * 100.0).round() as i64).max(0);
                }
            }
        }
    }
    0
}

/// Validates ISO date (`YYYY-MM-DD`) and falls back to `today` when malformed.
fn normalize_iso_date(raw: Option<&str>, today: &str) -> String {
    let candidate = raw.map(str::trim).unwrap_or("");
    if candidate.len() == 10
        && candidate.as_bytes()[4] == b'-'
        && candidate.as_bytes()[7] == b'-'
        && chrono::NaiveDate::parse_from_str(candidate, "%Y-%m-%d").is_ok()
    {
        candidate.to_string()
    } else {
        today.to_string()
    }
}

/// Maps any AI-produced category string to the closest canonical [`FINANCE_CATEGORIES`] label.
fn normalize_category(raw: Option<&str>, fallback: &str) -> String {
    let Some(text) = raw.map(str::trim).filter(|s| !s.is_empty()) else {
        return fallback.to_string();
    };
    let needle = strip_diacritics(&text.to_lowercase());
    for valid in FINANCE_CATEGORIES {
        if strip_diacritics(&valid.to_lowercase()) == needle {
            return (*valid).to_string();
        }
    }
    for valid in FINANCE_CATEGORIES {
        let v_norm = strip_diacritics(&valid.to_lowercase());
        if needle.contains(&v_norm) || v_norm.contains(&needle) {
            return (*valid).to_string();
        }
    }
    fallback.to_string()
}

/// Resolves an account ID either by exact ID or by normalized name matching against existing accounts.
/// Returns `(resolved_id, display_name)` while preserving a newly proposed account name when it
/// matches an account/card being created earlier in the same batch.
fn resolve_account_reference(
    raw_id: Option<&str>,
    raw_name: Option<&str>,
    accounts: &[FinanceAccount],
    pending_names: &[String],
    cash_only: bool,
) -> (Option<String>, Option<String>) {
    let candidates: Vec<&FinanceAccount> = accounts
        .iter()
        .filter(|a| !cash_only || !a.kind.is_card())
        .collect();

    if let Some(id) = raw_id.map(str::trim).filter(|s| !s.is_empty()) {
        if let Some(found) = candidates.iter().find(|a| a.id == id) {
            return (Some(found.id.clone()), Some(found.name.clone()));
        }
    }

    if let Some(name) = raw_name.map(str::trim).filter(|s| !s.is_empty()) {
        let needle = strip_diacritics(&name.to_lowercase());
        // Prefer exact match against existing accounts first.
        if let Some(found) = candidates
            .iter()
            .find(|a| strip_diacritics(&a.name.to_lowercase()) == needle)
        {
            return (Some(found.id.clone()), Some(found.name.clone()));
        }
        // If this name refers to an account/card being created in this same batch, keep its name
        // unresolved so the UI binds it to the newly created ID once the user confirms that step.
        if let Some(pending) = pending_names.iter().find(|p| {
            let pn = strip_diacritics(&p.to_lowercase());
            pn == needle || pn.contains(&needle) || needle.contains(&pn)
        }) {
            return (None, Some(pending.clone()));
        }
        // Partial fuzzy match against existing accounts (longest name wins).
        let mut ranked = candidates.clone();
        ranked.sort_by(|a, b| b.name.len().cmp(&a.name.len()));
        if let Some(found) = ranked.iter().find(|a| {
            let an = strip_diacritics(&a.name.to_lowercase());
            !an.is_empty() && (an.contains(&needle) || needle.contains(&an))
        }) {
            return (Some(found.id.clone()), Some(found.name.clone()));
        }
        return (None, Some(name.to_string()));
    }

    // Default to the first available matching account when none was specified.
    if let Some(first) = candidates.first() {
        return (Some(first.id.clone()), Some(first.name.clone()));
    }
    (None, None)
}

/// Parses and validates an AI JSON string into a structured [`AiVoicePlanResponse`].
pub fn parse_ai_actions_json(
    raw_content: &str,
    transcript: &str,
    accounts: &[FinanceAccount],
    today: &str,
) -> CoreResult<AiVoicePlanResponse> {
    let json_slice = extract_json_object(raw_content).ok_or_else(|| {
        CoreError::Validation(
            "A IA não retornou um JSON válido para o comando de voz. Tente novamente.".into(),
        )
    })?;

    let root: Value = serde_json::from_str(json_slice).map_err(|e| {
        CoreError::Validation(format!(
            "Não foi possível interpretar a resposta estruturada da IA: {e}"
        ))
    })?;

    let summary = root
        .get("summary")
        .and_then(|v| v.as_str())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("Ações identificadas a partir do seu áudio.")
        .to_string();

    let raw_actions = root
        .get("actions")
        .and_then(|v| v.as_array())
        .cloned()
        .unwrap_or_default();

    let mut actions = Vec::new();
    let mut pending_account_names: Vec<String> = Vec::new();

    for item in raw_actions {
        let kind = item
            .get("kind")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .trim();

        match kind {
            "createAccount" => {
                let name = item
                    .get("name")
                    .and_then(|v| v.as_str())
                    .map(str::trim)
                    .unwrap_or("")
                    .to_string();
                if name.is_empty() {
                    continue;
                }
                let raw_kind = item
                    .get("accountKind")
                    .or_else(|| item.get("type"))
                    .and_then(|v| v.as_str())
                    .unwrap_or("account");
                let mut account_kind = AccountKind::parse_canonical(raw_kind);
                if account_kind.is_card() {
                    account_kind = AccountKind::Account;
                }
                let opening_balance_cents =
                    parse_cents_field(&item, "openingBalanceCents", &["openingBalance", "balance"]);
                pending_account_names.push(name.clone());
                actions.push(AiProposedAction::CreateAccount {
                    name,
                    account_kind,
                    opening_balance_cents,
                });
            }
            "createCard" => {
                let name = item
                    .get("name")
                    .and_then(|v| v.as_str())
                    .map(str::trim)
                    .unwrap_or("")
                    .to_string();
                if name.is_empty() {
                    continue;
                }
                let credit_limit_cents =
                    parse_cents_field(&item, "creditLimitCents", &["creditLimit", "limit"]);
                let closing_day = item
                    .get("closingDay")
                    .and_then(|v| v.as_u64())
                    .map(|d| (d as u32).clamp(1, 28))
                    .unwrap_or(25);
                let due_day = item
                    .get("dueDay")
                    .and_then(|v| v.as_u64())
                    .map(|d| (d as u32).clamp(1, 28))
                    .unwrap_or(5);
                let last_four_digits = item
                    .get("lastFourDigits")
                    .and_then(|v| v.as_str())
                    .map(|s| s.chars().filter(|c| c.is_ascii_digit()).take(4).collect::<String>())
                    .filter(|s| s.len() == 4);

                pending_account_names.push(name.clone());
                actions.push(AiProposedAction::CreateCard {
                    name,
                    credit_limit_cents,
                    closing_day,
                    due_day,
                    last_four_digits,
                });
            }
            "createBudget" => {
                let category = normalize_category(
                    item.get("category").and_then(|v| v.as_str()),
                    "Outros",
                );
                let limit_cents =
                    parse_cents_field(&item, "limitCents", &["limit", "amount"]);
                if limit_cents <= 0 {
                    continue;
                }
                actions.push(AiProposedAction::CreateBudget {
                    category,
                    limit_cents,
                });
            }
            "createTransaction" => {
                let raw_type = item
                    .get("type")
                    .and_then(|v| v.as_str())
                    .unwrap_or("expense");
                let tx_type = match TransactionType::parse(raw_type) {
                    TransactionType::CardPayment => TransactionType::Expense,
                    other => other,
                };
                let amount_cents =
                    parse_cents_field(&item, "amountCents", &["amount", "value"]);
                if amount_cents <= 0 {
                    continue;
                }
                let default_cat = if tx_type == TransactionType::Income {
                    "Salário"
                } else {
                    "Outros"
                };
                let category = if tx_type == TransactionType::Transfer {
                    "Outros".to_string()
                } else {
                    normalize_category(item.get("category").and_then(|v| v.as_str()), default_cat)
                };
                let name = item
                    .get("name")
                    .and_then(|v| v.as_str())
                    .map(str::trim)
                    .filter(|s| !s.is_empty())
                    .unwrap_or(if tx_type == TransactionType::Transfer {
                        "Transferência"
                    } else {
                        &category
                    })
                    .to_string();
                let date = normalize_iso_date(item.get("date").and_then(|v| v.as_str()), today);
                let cash_only = tx_type != TransactionType::Expense;
                let (account_id, account_name) = resolve_account_reference(
                    item.get("accountId").and_then(|v| v.as_str()),
                    item.get("accountName").and_then(|v| v.as_str()),
                    accounts,
                    &pending_account_names,
                    cash_only,
                );
                let (target_account_id, target_account_name) =
                    if tx_type == TransactionType::Transfer {
                        resolve_account_reference(
                            item.get("targetAccountId").and_then(|v| v.as_str()),
                            item.get("targetAccountName").and_then(|v| v.as_str()),
                            accounts,
                            &pending_account_names,
                            true,
                        )
                    } else {
                        (None, None)
                    };
                let status = item
                    .get("status")
                    .and_then(|v| v.as_str())
                    .map(TransactionStatus::parse)
                    .unwrap_or(TransactionStatus::Paid);
                let notes = item
                    .get("notes")
                    .and_then(|v| v.as_str())
                    .map(str::trim)
                    .unwrap_or("")
                    .to_string();
                let mode = match item.get("mode").and_then(|v| v.as_str()).unwrap_or("single") {
                    "recurring" => RecurrenceMode::Recurring,
                    "installment" => RecurrenceMode::Installment,
                    _ => RecurrenceMode::Single,
                };
                let installment_count = if mode == RecurrenceMode::Installment {
                    item.get("installmentCount")
                        .and_then(|v| v.as_u64())
                        .map(|n| (n as u32).clamp(2, 60))
                        .unwrap_or(2)
                } else {
                    1
                };

                actions.push(AiProposedAction::CreateTransaction {
                    name,
                    category,
                    amount_cents,
                    date,
                    tx_type,
                    account_id,
                    account_name,
                    target_account_id,
                    target_account_name,
                    status,
                    notes,
                    mode,
                    installment_count,
                });
            }
            _ => {}
        }
    }

    Ok(AiVoicePlanResponse {
        transcript: transcript.trim().to_string(),
        summary,
        used_ai: true,
        actions,
    })
}

/// Builds a deterministic local single-transaction fallback when no AI provider is configured.
pub fn fallback_voice_plan(transcript: &str, accounts: &[FinanceAccount]) -> AiVoicePlanResponse {
    let draft = parse_voice_transcript(transcript, accounts);
    let acc_name = draft
        .account_id
        .as_deref()
        .and_then(|id| accounts.iter().find(|a| a.id == id))
        .map(|a| a.name.clone());
    let target_name = draft
        .target_account_id
        .as_deref()
        .and_then(|id| accounts.iter().find(|a| a.id == id))
        .map(|a| a.name.clone());

    let actions = if draft.amount_cents > 0 {
        vec![AiProposedAction::CreateTransaction {
            name: draft.name,
            category: draft.category,
            amount_cents: draft.amount_cents,
            date: draft.date,
            tx_type: draft.tx_type,
            account_id: draft.account_id,
            account_name: acc_name,
            target_account_id: draft.target_account_id,
            target_account_name: target_name,
            status: draft.status,
            notes: String::new(),
            mode: draft.mode,
            installment_count: draft.installment_count,
        }]
    } else {
        vec![]
    };

    let summary = if actions.is_empty() {
        "Configure um provedor de IA em Configurações para interpretar frases livres, múltiplos lançamentos, contas, cartões e metas.".to_string()
    } else {
        "Interpretado localmente (configure um provedor de IA em Configurações para múltiplos itens, contas, cartões e metas).".to_string()
    };

    AiVoicePlanResponse {
        transcript: transcript.trim().to_string(),
        summary,
        used_ai: false,
        actions,
    }
}

/// Interprets a spoken transcript using the configured AI provider when available,
/// falling back gracefully to the deterministic local parser when AI is unconfigured.
pub async fn process_voice_actions_with_ai(
    settings: &AiSettings,
    api_key: Option<&str>,
    transcript: &str,
    accounts: &[FinanceAccount],
) -> CoreResult<AiVoicePlanResponse> {
    let clean = transcript.trim();
    if clean.is_empty() {
        return Err(CoreError::Validation(
            "Nenhum áudio ou texto foi captado para processar.".into(),
        ));
    }

    if !is_ai_configured(settings, api_key) {
        return Ok(fallback_voice_plan(clean, accounts));
    }

    let today = today_iso();
    let system_prompt = build_voice_actions_system_prompt(accounts, &today);
    let messages = vec![AiChatMessage {
        role: "user".to_string(),
        content: clean.to_string(),
    }];

    let reply = query_ai_provider(settings, api_key, system_prompt, &messages).await?;
    parse_ai_actions_json(&reply.answer, clean, accounts, &today)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::core::domain::VectorClock;

    fn sample_accounts() -> Vec<FinanceAccount> {
        vec![FinanceAccount {
            id: "acc_itau".into(),
            name: "Itaú".into(),
            kind: AccountKind::Account,
            opening_balance_cents: 100_000,
            credit_limit_cents: 0,
            closing_day: 1,
            due_day: 10,
            archived: false,
            card_brand: None,
            last_four_digits: None,
            card_style: None,
            updated_at: 0,
            deleted_at: None,
            origin_device_id: "test".into(),
            vector_clock: VectorClock::new(),
        }]
    }

    #[test]
    fn parses_multi_action_fenced_json_with_card_tx_account_and_budget() {
        let raw = r#"```json
        {
          "summary": "Criar cartão Nubank, lançar mercado nele, criar conta Inter e meta de Alimentação.",
          "actions": [
            {
              "kind": "createCard",
              "name": "Nubank Black",
              "creditLimitCents": 500000,
              "closingDay": 10,
              "dueDay": 17,
              "lastFourDigits": "1234"
            },
            {
              "kind": "createTransaction",
              "name": "Mercado",
              "category": "Alimentação",
              "amount": 120.5,
              "date": "2026-12-28",
              "type": "expense",
              "accountId": null,
              "accountName": "Nubank Black",
              "status": "paid",
              "mode": "single"
            },
            {
              "kind": "createAccount",
              "name": "Banco Inter",
              "accountKind": "digital",
              "openingBalanceCents": 250000
            },
            {
              "kind": "createBudget",
              "category": "Alimentacao",
              "limitCents": 150000
            }
          ]
        }
        ```"#;

        let res = parse_ai_actions_json(
            raw,
            "Cria cartão Nubank Black limite 5 mil fecha 10 vence 17...",
            &sample_accounts(),
            "2026-12-28",
        )
        .unwrap();

        assert!(res.used_ai);
        assert_eq!(res.actions.len(), 4);

        match &res.actions[0] {
            AiProposedAction::CreateCard {
                name,
                credit_limit_cents,
                closing_day,
                due_day,
                last_four_digits,
            } => {
                assert_eq!(name, "Nubank Black");
                assert_eq!(*credit_limit_cents, 500_000);
                assert_eq!(*closing_day, 10);
                assert_eq!(*due_day, 17);
                assert_eq!(last_four_digits.as_deref(), Some("1234"));
            }
            other => panic!("unexpected action[0]: {other:?}"),
        }

        match &res.actions[1] {
            AiProposedAction::CreateTransaction {
                name,
                amount_cents,
                account_id,
                account_name,
                ..
            } => {
                assert_eq!(name, "Mercado");
                assert_eq!(*amount_cents, 12_050);
                // Preserves pending card name created in step 0 so UI binds it after confirmation.
                assert_eq!(*account_id, None);
                assert_eq!(account_name.as_deref(), Some("Nubank Black"));
            }
            other => panic!("unexpected action[1]: {other:?}"),
        }

        match &res.actions[2] {
            AiProposedAction::CreateAccount {
                name,
                account_kind,
                opening_balance_cents,
            } => {
                assert_eq!(name, "Banco Inter");
                assert_eq!(*account_kind, AccountKind::Digital);
                assert_eq!(*opening_balance_cents, 250_000);
            }
            other => panic!("unexpected action[2]: {other:?}"),
        }

        match &res.actions[3] {
            AiProposedAction::CreateBudget {
                category,
                limit_cents,
            } => {
                assert_eq!(category, "Alimentação");
                assert_eq!(*limit_cents, 150_000);
            }
            other => panic!("unexpected action[3]: {other:?}"),
        }
    }

    #[test]
    fn fallback_voice_plan_parses_single_transaction_without_ai() {
        let plan = fallback_voice_plan("Gastei 42,90 no almoço no Itaú", &sample_accounts());
        assert!(!plan.used_ai);
        assert_eq!(plan.actions.len(), 1);
        match &plan.actions[0] {
            AiProposedAction::CreateTransaction {
                amount_cents,
                category,
                account_id,
                ..
            } => {
                assert_eq!(*amount_cents, 4_290);
                assert_eq!(category, "Alimentação");
                assert_eq!(account_id.as_deref(), Some("acc_itau"));
            }
            other => panic!("unexpected fallback action: {other:?}"),
        }
    }
}
