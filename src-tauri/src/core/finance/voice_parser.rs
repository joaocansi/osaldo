//! Natural-language Brazilian Portuguese voice-entry parser.
//!
//! Powers the Mobile center `+` -> **Microphone (Entrada por voz)** flow (and quick text entry).
//! Given a spoken phrase such as:
//! - `"Gastei 85,50 no almoço no Itaú Black"`
//! - `"Recebi 9500 de salário no Itaú"`
//! - `"Transferi 500 do Itaú para Nubank"`
//! - `"Aluguel de 2400 reais mensal no Itaú"`
//!
//! This module extracts the amount in integer cents, transaction type, category, matched account
//! or credit card, recurrence mode, and clean description so the user only needs to verify and tap Save.

use crate::core::domain::{
    strip_diacritics, today_iso, FinanceAccount, RecurrenceMode, TransactionStatus, TransactionType,
};
use serde::{Deserialize, Serialize};

/// Pre-filled draft returned to the UI after parsing a voice transcript.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VoiceEntryDraft {
    pub transcript: String,
    pub name: String,
    pub amount_cents: i64,
    #[serde(rename = "type")]
    pub tx_type: TransactionType,
    pub category: String,
    pub account_id: Option<String>,
    pub target_account_id: Option<String>,
    pub date: String,
    pub status: TransactionStatus,
    pub mode: RecurrenceMode,
    pub installment_count: u32,
}

/// Parses a PT-BR spoken phrase into a structured [`VoiceEntryDraft`].
pub fn parse_voice_transcript(transcript: &str, accounts: &[FinanceAccount]) -> VoiceEntryDraft {
    let raw = transcript.trim();
    let lower = strip_diacritics(&raw.to_lowercase());

    // 1. Detect transaction type from Portuguese action verbs.
    let tx_type = if lower.contains("transfer") || lower.contains("mandei do ") {
        TransactionType::Transfer
    } else if lower.contains("recebi")
        || lower.contains("ganhei")
        || lower.contains("salario")
        || lower.contains("entrada")
        || lower.contains("deposito")
    {
        TransactionType::Income
    } else {
        TransactionType::Expense
    };

    // 2. Extract monetary amount in cents (handles "85,50", "1.200,00", "85 reais e 50", "85").
    let amount_cents = extract_amount_cents(&lower);

    // 3. Detect recurrence or installment counts ("mensal", "todo mês", "em 10x", "10 parcelas").
    let (mode, installment_count) = extract_recurrence(&lower);

    // 4. Detect date shortcut ("ontem" -> yesterday, default -> today).
    let date = if lower.contains("ontem") {
        chrono::Local::now()
            .date_naive()
            .pred_opt()
            .map(|d| d.format("%Y-%m-%d").to_string())
            .unwrap_or_else(today_iso)
    } else {
        today_iso()
    };

    // 5. Match accounts/cards mentioned in the transcript (longest name matches first so
    //    "Itaú Black" wins over "Itaú").
    let (account_id, target_account_id) = match_accounts(&lower, tx_type, accounts);

    // 6. Infer category from Portuguese keywords.
    let category = infer_category(&lower, tx_type);

    // 7. Build a clean title from the transcript.
    let name = infer_description(raw, &category, tx_type);

    let status = if lower.contains("pendente") || lower.contains("vou pagar") {
        TransactionStatus::Pending
    } else {
        TransactionStatus::Paid
    };

    VoiceEntryDraft {
        transcript: raw.to_string(),
        name,
        amount_cents,
        tx_type,
        category,
        account_id,
        target_account_id,
        date,
        status,
        mode,
        installment_count,
    }
}

fn extract_amount_cents(lower: &str) -> i64 {
    // Handle spoken "85 reais e 50" pattern first.
    let tokens: Vec<&str> = lower.split_whitespace().collect();
    for i in 0..tokens.len() {
        if (tokens[i] == "reais" || tokens[i] == "real") && i > 0 {
            if let Some(reais) = parse_number_cents(tokens[i - 1]) {
                let extra_cents = if i + 2 < tokens.len() && tokens[i + 1] == "e" {
                    tokens[i + 2]
                        .trim_matches(|c: char| !c.is_ascii_digit())
                        .parse::<i64>()
                        .ok()
                        .filter(|&c| c < 100)
                        .unwrap_or(0)
                } else {
                    0
                };
                if reais > 0 {
                    return reais + extra_cents;
                }
            }
        }
    }

    // Fallback: first standalone numeric token that is not an installment marker ("10x").
    for tok in &tokens {
        if tok.ends_with('x') {
            continue;
        }
        let cleaned = tok.trim_start_matches("r$").trim_matches(|c: char| {
            !c.is_ascii_digit() && c != ',' && c != '.'
        });
        if cleaned.is_empty() {
            continue;
        }
        if let Some(cents) = parse_number_cents(cleaned) {
            if cents > 0 {
                return cents;
            }
        }
    }
    0
}

fn parse_number_cents(token: &str) -> Option<i64> {
    if token.contains(',') {
        let no_thousands = token.replace('.', "");
        let mut parts = no_thousands.split(',');
        let int_part = parts.next()?.parse::<i64>().ok()?;
        let frac_raw = parts.next().unwrap_or("0");
        let frac = match frac_raw.len() {
            0 => 0,
            1 => frac_raw.parse::<i64>().ok()? * 10,
            _ => frac_raw[..2].parse::<i64>().ok()?,
        };
        return Some(int_part * 100 + frac);
    }
    if token.contains('.') {
        let parts: Vec<&str> = token.split('.').collect();
        if parts.len() == 2 && parts[1].len() <= 2 {
            let int_part = parts[0].parse::<i64>().ok()?;
            let frac = if parts[1].len() == 1 {
                parts[1].parse::<i64>().ok()? * 10
            } else {
                parts[1].parse::<i64>().ok()?
            };
            return Some(int_part * 100 + frac);
        }
        let no_dots = token.replace('.', "");
        return Some(no_dots.parse::<i64>().ok()? * 100);
    }
    Some(token.parse::<i64>().ok()? * 100)
}

fn extract_recurrence(lower: &str) -> (RecurrenceMode, u32) {
    if lower.contains("mensal") || lower.contains("todo mes") || lower.contains("fixo") || lower.contains("fixa") {
        return (RecurrenceMode::Recurring, 1);
    }
    for tok in lower.split_whitespace() {
        if let Some(prefix) = tok.strip_suffix('x') {
            if let Ok(n) = prefix.parse::<u32>() {
                if (2..=60).contains(&n) {
                    return (RecurrenceMode::Installment, n);
                }
            }
        }
    }
    let words: Vec<&str> = lower.split_whitespace().collect();
    for i in 1..words.len() {
        if words[i].starts_with("parcela") || words[i].starts_with("veze") {
            if let Ok(n) = words[i - 1].parse::<u32>() {
                if (2..=60).contains(&n) {
                    return (RecurrenceMode::Installment, n);
                }
            }
        }
    }
    (RecurrenceMode::Single, 1)
}

fn match_accounts(
    lower: &str,
    tx_type: TransactionType,
    accounts: &[FinanceAccount],
) -> (Option<String>, Option<String>) {
    // Sort candidate accounts by name length descending so specific names ("Itaú Black") match before ("Itaú").
    let mut ranked: Vec<&FinanceAccount> = accounts.iter().collect();
    ranked.sort_by(|a, b| b.name.len().cmp(&a.name.len()));

    let mut matched: Vec<(usize, &FinanceAccount)> = Vec::new();
    let mut masked = lower.to_string();

    for acc in ranked {
        let needle = strip_diacritics(&acc.name.to_lowercase());
        if needle.is_empty() {
            continue;
        }
        if let Some(pos) = masked.find(&needle) {
            matched.push((pos, acc));
            // Mask matched span with spaces so shorter names don't double-match the same substring.
            let spaces = " ".repeat(needle.len());
            masked.replace_range(pos..pos + needle.len(), &spaces);
        }
    }
    matched.sort_by_key(|(pos, _)| *pos);

    if tx_type == TransactionType::Transfer {
        let cash: Vec<String> = matched
            .into_iter()
            .filter(|(_, a)| !a.kind.is_card())
            .map(|(_, a)| a.id.clone())
            .collect();
        let src = cash
            .first()
            .cloned()
            .or_else(|| accounts.iter().find(|a| !a.kind.is_card()).map(|a| a.id.clone()));
        let dst = cash.get(1).cloned().or_else(|| {
            accounts
                .iter()
                .find(|a| !a.kind.is_card() && Some(&a.id) != src.as_ref())
                .map(|a| a.id.clone())
        });
        return (src, dst);
    }

    let first = matched
        .first()
        .map(|(_, a)| a.id.clone())
        .or_else(|| accounts.first().map(|a| a.id.clone()));
    (first, None)
}

fn infer_category(lower: &str, tx_type: TransactionType) -> String {
    if tx_type == TransactionType::Income {
        return "Salário".to_string();
    }
    let rules: &[(&[&str], &str)] = &[
        (&["almoco", "jantar", "cafe", "mercado", "supermercado", "ifood", "restaurante", "lanche", "padaria"], "Alimentação"),
        (&["aluguel", "condominio", "energia", "luz", "agua", "gas", "casa", "apartamento"], "Moradia"),
        (&["uber", "99", "gasolina", "combustivel", "metro", "onibus", "estacionamento", "pedagio"], "Transporte"),
        (&["cinema", "viagem", "bar", "show", "lazer", "jogo", "ingresso"], "Lazer"),
        (&["farmacia", "medico", "dentista", "hospital", "exame", "academia", "saude"], "Saúde"),
        (&["curso", "faculdade", "escola", "livro", "mensalidade", "educacao"], "Educação"),
        (&["internet", "netflix", "spotify", "icloud", "assinatura", "streaming", "fibra"], "Assinaturas"),
        (&["macbook", "celular", "roupa", "tenis", "amazon", "mercado livre", "compra", "loja"], "Compras"),
    ];
    for (keywords, category) in rules {
        if keywords.iter().any(|k| lower.contains(k)) {
            return (*category).to_string();
        }
    }
    "Outros".to_string()
}

fn infer_description(raw: &str, category: &str, tx_type: TransactionType) -> String {
    if raw.is_empty() {
        return match tx_type {
            TransactionType::Transfer => "Transferência".to_string(),
            TransactionType::Income => "Receita".to_string(),
            _ => category.to_string(),
        };
    }
    // Capitalize first letter and trim to a clean ledger-sized description.
    let mut chars = raw.chars();
    let capitalized = match chars.next() {
        Some(first) => first.to_uppercase().collect::<String>() + chars.as_str(),
        None => category.to_string(),
    };
    capitalized.chars().take(60).collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::core::domain::{AccountKind, VectorClock};

    fn sample_accounts() -> Vec<FinanceAccount> {
        vec![
            FinanceAccount {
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
            },
            FinanceAccount {
                id: "acc_nubank".into(),
                name: "Nubank".into(),
                kind: AccountKind::Digital,
                opening_balance_cents: 50_000,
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
            },
            FinanceAccount {
                id: "card_itau_black".into(),
                name: "Itaú Black".into(),
                kind: AccountKind::Card,
                opening_balance_cents: 0,
                credit_limit_cents: 1_500_000,
                closing_day: 25,
                due_day: 5,
                archived: false,
                card_brand: None,
                last_four_digits: Some("4821".into()),
                card_style: None,
                updated_at: 0,
                deleted_at: None,
                origin_device_id: "test".into(),
                vector_clock: VectorClock::new(),
            },
        ]
    }

    #[test]
    fn parses_expense_on_credit_card() {
        let accounts = sample_accounts();
        let draft = parse_voice_transcript("Gastei 85 reais e 50 no almoço no Itaú Black", &accounts);
        assert_eq!(draft.tx_type, TransactionType::Expense);
        assert_eq!(draft.amount_cents, 8550);
        assert_eq!(draft.category, "Alimentação");
        assert_eq!(draft.account_id.as_deref(), Some("card_itau_black"));
    }

    #[test]
    fn parses_transfer_between_cash_accounts() {
        let accounts = sample_accounts();
        let draft = parse_voice_transcript("Transferi 500 do Itaú para Nubank", &accounts);
        assert_eq!(draft.tx_type, TransactionType::Transfer);
        assert_eq!(draft.amount_cents, 50_000);
        assert_eq!(draft.account_id.as_deref(), Some("acc_itau"));
        assert_eq!(draft.target_account_id.as_deref(), Some("acc_nubank"));
    }

    #[test]
    fn parses_monthly_recurrence_and_installments() {
        let accounts = sample_accounts();
        let rec = parse_voice_transcript("Aluguel 2400 mensal no Itaú", &accounts);
        assert_eq!(rec.mode, RecurrenceMode::Recurring);
        assert_eq!(rec.category, "Moradia");

        let inst = parse_voice_transcript("MacBook 850 em 10x no Itaú Black", &accounts);
        assert_eq!(inst.mode, RecurrenceMode::Installment);
        assert_eq!(inst.installment_count, 10);
    }
}
