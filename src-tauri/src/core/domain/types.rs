//! Core financial domain entities, canonical enums, and sync metadata.
//!
//! ## Key Design Decisions
//! 1. **Integer Cents (`i64`)**: All monetary values are stored in integer cents (e.g. `1250` = R$ 12,50)
//!    to completely eliminate IEEE-754 floating-point rounding bugs.
//! 2. **Wire Compatibility**: All structs use `#[serde(rename_all = "camelCase")]` so serialized
//!    JSON matches both the React frontend DTOs and existing `schemaVersion: 3` Google Drive backups.

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

/// Canonical spending/income categories supported across Desktop and Mobile.
pub const FINANCE_CATEGORIES: &[&str] = &[
    "Alimentação",
    "Moradia",
    "Transporte",
    "Lazer",
    "Saúde",
    "Educação",
    "Assinaturas",
    "Compras",
    "Salário",
    "Outros",
];

/// Logical clock mapping `device_id -> monotonic_counter`.
///
/// Using `BTreeMap` instead of `HashMap` ensures deterministic key ordering when
/// serializing JSON snapshots for encrypted sync.
pub type VectorClock = BTreeMap<String, u64>;

/// Classifies a payment method as either a cash/asset account or a credit card.
///
/// Notice how Rust enums make illegal states unrepresentable: an account's kind
/// can only be one of these seven variants.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum AccountKind {
    /// Traditional checking account (`Conta corrente`).
    Account,
    /// Digital bank account (`Conta digital`).
    Digital,
    /// Savings / emergency reserve (`Poupança / Reserva`).
    Savings,
    /// Investment brokerage (`Investimentos`).
    Investment,
    /// Physical wallet / cash (`Carteira / Dinheiro`).
    Cash,
    /// Meal/food vouchers and benefits (`Benefícios`).
    Benefit,
    /// Credit card liability (`Cartão de crédito`).
    Card,
}

impl AccountKind {
    /// Returns `true` when this payment method is a credit card rather than a cash account.
    pub fn is_card(self) -> bool {
        matches!(self, Self::Card)
    }

    /// Returns the human-readable Brazilian Portuguese label for UI display.
    pub fn label_pt_br(self) -> &'static str {
        match self {
            Self::Account => "Conta corrente",
            Self::Digital => "Conta digital",
            Self::Savings => "Poupança / Reserva",
            Self::Investment => "Investimentos",
            Self::Cash => "Carteira / Dinheiro",
            Self::Benefit => "Benefícios",
            Self::Card => "Cartão de crédito",
        }
    }

    /// Normalizes free-form PT-BR or EN strings into a canonical [`AccountKind`].
    pub fn parse_canonical(raw: &str) -> Self {
        let normalized = strip_diacritics(&raw.trim().to_lowercase())
            .replace(['_', '-'], " ")
            .split_whitespace()
            .collect::<Vec<_>>()
            .join(" ");

        match normalized.as_str() {
            "card" | "credit card" | "creditcard" | "cartao" | "cartao de credito" => Self::Card,
            "cash" | "wallet" | "carteira" | "dinheiro" | "especie" => Self::Cash,
            "digital" | "conta digital" | "banco digital" => Self::Digital,
            "savings" | "saving" | "poupanca" | "reserva" | "cdi" | "caixinha" => Self::Savings,
            "investment" | "investments" | "investimento" | "investimentos" | "corretora" => {
                Self::Investment
            }
            "benefit" | "benefits" | "beneficio" | "beneficios" | "vr" | "va" | "vale" => {
                Self::Benefit
            }
            _ => Self::Account,
        }
    }

    /// Converts the enum into its canonical storage/JSON string value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Account => "account",
            Self::Digital => "digital",
            Self::Savings => "savings",
            Self::Investment => "investment",
            Self::Cash => "cash",
            Self::Benefit => "benefit",
            Self::Card => "card",
        }
    }
}

/// Supported credit card networks.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum CardBrand {
    Mastercard,
    Visa,
    Elo,
    Amex,
    Hipercard,
    Other,
}

/// Distinguishes the accounting behavior of a ledger entry.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum TransactionType {
    Expense,
    Income,
    Transfer,
    CardPayment,
}

impl TransactionType {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Expense => "expense",
            Self::Income => "income",
            Self::Transfer => "transfer",
            Self::CardPayment => "cardPayment",
        }
    }

    pub fn parse(raw: &str) -> Self {
        match raw {
            "income" => Self::Income,
            "transfer" => Self::Transfer,
            "cardPayment" => Self::CardPayment,
            _ => Self::Expense,
        }
    }
}

/// Settlement lifecycle state of a transaction.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum TransactionStatus {
    Paid,
    Pending,
    Planned,
}

impl TransactionStatus {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Paid => "paid",
            Self::Pending => "pending",
            Self::Planned => "planned",
        }
    }

    pub fn parse(raw: &str) -> Self {
        match raw {
            "paid" => Self::Paid,
            "planned" => Self::Planned,
            _ => Self::Pending,
        }
    }
}

/// How a newly created transaction repeats over time.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum RecurrenceMode {
    #[default]
    Single,
    Recurring,
    Installment,
}

/// Controls whether editing/deleting a recurring or installment item affects
/// only the selected occurrence or all future occurrences in the same series.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub enum EditScope {
    #[default]
    OnlyThis,
    ThisAndFuture,
}

/// Represents either a cash/bank account or a credit card.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FinanceAccount {
    pub id: String,
    pub name: String,
    pub kind: AccountKind,
    pub opening_balance_cents: i64,
    pub credit_limit_cents: i64,
    pub closing_day: u32,
    pub due_day: u32,
    #[serde(default)]
    pub archived: bool,
    #[serde(default)]
    pub card_brand: Option<CardBrand>,
    #[serde(default)]
    pub last_four_digits: Option<String>,
    #[serde(default)]
    pub card_style: Option<String>,
    #[serde(default)]
    pub updated_at: i64,
    #[serde(default)]
    pub deleted_at: Option<i64>,
    #[serde(default)]
    pub origin_device_id: String,
    #[serde(default)]
    pub vector_clock: VectorClock,
}

/// Represents a financial movement (income, expense, transfer, or credit card invoice payment).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FinanceTransaction {
    pub id: String,
    pub name: String,
    pub category: String,
    pub amount_cents: i64,
    /// Purchase or entry date in ISO `YYYY-MM-DD` format.
    pub date: String,
    /// Settlement or card invoice due date in ISO `YYYY-MM-DD` format.
    pub due_date: String,
    #[serde(rename = "type")]
    pub tx_type: TransactionType,
    pub account_id: String,
    #[serde(default)]
    pub target_account_id: Option<String>,
    pub status: TransactionStatus,
    #[serde(default)]
    pub notes: String,
    /// `"none"` or `"monthly"`.
    #[serde(default = "default_recurrence_none")]
    pub recurrence: String,
    #[serde(default)]
    pub series_id: Option<String>,
    #[serde(default)]
    pub installment_group_id: Option<String>,
    #[serde(default = "default_one")]
    pub installment_number: u32,
    #[serde(default = "default_one")]
    pub installment_count: u32,
    /// True when this occurrence was dynamically projected from a [`FinanceRecurrence`] rule
    /// and has not yet been materialized into SQLite.
    #[serde(default)]
    pub projected: bool,
    #[serde(default)]
    pub updated_at: i64,
    #[serde(default)]
    pub deleted_at: Option<i64>,
    #[serde(default)]
    pub origin_device_id: String,
    #[serde(default)]
    pub vector_clock: VectorClock,
}

fn default_recurrence_none() -> String {
    "none".to_string()
}

fn default_one() -> u32 {
    1
}

/// Monthly spending limit for a single category.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FinanceBudget {
    pub id: String,
    pub category: String,
    pub limit_cents: i64,
    #[serde(default)]
    pub updated_at: i64,
    #[serde(default)]
    pub deleted_at: Option<i64>,
    #[serde(default)]
    pub origin_device_id: String,
    #[serde(default)]
    pub vector_clock: VectorClock,
}

/// Rule describing an infinite monthly recurring transaction.
///
/// Rather than pre-inserting N copies into the database, a single active rule projects
/// virtual occurrences on the fly for any requested month range.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FinanceRecurrence {
    pub id: String,
    /// JSON-serialized [`crate::core::finance::recurrence::RecurrenceTemplate`].
    pub transaction_template_json: String,
    /// Currently `"monthly"`.
    #[serde(default = "default_frequency_monthly")]
    pub frequency: String,
    /// `"active"`, `"paused"`, or `"ended"`.
    #[serde(default = "default_status_active")]
    pub status: String,
    /// First ISO date (`YYYY-MM-DD`) when the rule applies.
    pub starts_on: String,
    /// Optional inclusive end date (`YYYY-MM-DD`) when terminated via `thisAndFuture`.
    #[serde(default)]
    pub ends_on: Option<String>,
    #[serde(default)]
    pub updated_at: i64,
    #[serde(default)]
    pub deleted_at: Option<i64>,
    #[serde(default)]
    pub origin_device_id: String,
    #[serde(default)]
    pub vector_clock: VectorClock,
}

fn default_frequency_monthly() -> String {
    "monthly".to_string()
}

fn default_status_active() -> String {
    "active".to_string()
}

/// Persisted key-value preference record synchronized across devices.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PreferenceRecord {
    pub key: String,
    pub value_json: String,
    pub synchronizable: bool,
    pub updated_at: i64,
    pub origin_device_id: String,
    pub vector_clock: VectorClock,
}

/// Deletion marker preventing deleted entities from resurrecting during multi-device sync.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TombstoneRecord {
    pub entity_type: String,
    pub entity_id: String,
    pub deleted_at: i64,
    pub origin_device_id: String,
    pub vector_clock: VectorClock,
}

/// Sync conflict persisted for diagnostics when two devices concurrently edit the same record.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConflictRecord {
    pub id: String,
    pub entity_type: String,
    pub entity_id: String,
    pub local_json: String,
    pub remote_json: String,
    pub created_at: i64,
}

/// AI provider configuration (the API key itself is stored separately in the secure store).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AiSettings {
    pub provider: String,
    pub endpoint: String,
    pub model: String,
    #[serde(default = "default_true")]
    pub voice_enabled: bool,
}

fn default_true() -> bool {
    true
}

impl Default for AiSettings {
    fn default() -> Self {
        Self {
            provider: "openai".to_string(),
            endpoint: "https://api.openai.com/v1".to_string(),
            model: "gpt-4.1-mini".to_string(),
            voice_enabled: true,
        }
    }
}

/// Theme preference for the unified Classic Ledger UI (`"light"` or `"dark"`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppearanceSettings {
    pub theme_mode: String,
}

impl Default for AppearanceSettings {
    fn default() -> Self {
        Self {
            theme_mode: "light".to_string(),
        }
    }
}

/// Keeps at most the last 4 numeric digits of a card identifier.
pub fn sanitize_last_four_digits(raw: Option<&str>) -> Option<String> {
    let digits: String = raw?.chars().filter(|c| c.is_ascii_digit()).collect();
    if digits.is_empty() {
        return None;
    }
    if digits.len() > 4 {
        Some(digits[digits.len() - 4..].to_string())
    } else {
        Some(digits)
    }
}

/// Lightweight Portuguese diacritic stripper used for accent-insensitive search & voice parsing.
pub fn strip_diacritics(input: &str) -> String {
    input
        .chars()
        .map(|c| match c {
            'á' | 'à' | 'ã' | 'â' | 'ä' => 'a',
            'é' | 'è' | 'ê' | 'ë' => 'e',
            'í' | 'ì' | 'î' | 'ï' => 'i',
            'ó' | 'ò' | 'õ' | 'ô' | 'ö' => 'o',
            'ú' | 'ù' | 'û' | 'ü' => 'u',
            'ç' => 'c',
            'Á' | 'À' | 'Ã' | 'Â' | 'Ä' => 'A',
            'É' | 'È' | 'Ê' | 'Ë' => 'E',
            'Í' | 'Ì' | 'Î' | 'Ï' => 'I',
            'Ó' | 'Ò' | 'Õ' | 'Ô' | 'Ö' => 'O',
            'Ú' | 'Ù' | 'Û' | 'Ü' => 'U',
            'Ç' => 'C',
            other => other,
        })
        .collect()
}
