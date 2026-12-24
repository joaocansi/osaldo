//! Core financial write use-cases enforcing domain invariants, vector-clock stamping,
//! infinite monthly recurrences, installment schedules, scope-aware edits/deletes,
//! historical-preserving account deletion, and credit card invoice payments.

use crate::core::domain::{
    add_months_to_iso_date, add_months_to_key, clamp_date_in_month, current_month_key, now_millis,
    sanitize_last_four_digits, to_month_key, AccountKind, CardBrand, EditScope, FinanceAccount,
    FinanceBudget, FinanceRecurrence, FinanceTransaction, RecurrenceMode, TombstoneRecord,
    TransactionStatus, TransactionType, VectorClock,
};
use crate::core::error::{CoreError, CoreResult};
use crate::core::finance::calculations::{resolve_card_invoice_due_date, validate_invoice_payment};
use crate::core::finance::recurrence::RecurrenceTemplate;
use crate::core::storage::SqliteDatabase;
use crate::core::sync::tick_clock;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

/// Payload for creating or updating an account or credit card.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateAccountInput {
    pub id: Option<String>,
    pub name: String,
    pub kind: String,
    #[serde(default)]
    pub opening_balance_cents: i64,
    #[serde(default)]
    pub credit_limit_cents: i64,
    #[serde(default = "default_closing_day")]
    pub closing_day: u32,
    #[serde(default = "default_due_day")]
    pub due_day: u32,
    pub card_brand: Option<CardBrand>,
    pub last_four_digits: Option<String>,
    pub card_style: Option<String>,
}

fn default_closing_day() -> u32 {
    1
}
fn default_due_day() -> u32 {
    10
}

/// Payload for creating a single, infinite recurring, or installment transaction.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateTransactionInput {
    pub name: String,
    pub category: String,
    pub amount_cents: i64,
    pub date: String,
    pub due_date: Option<String>,
    #[serde(rename = "type")]
    pub tx_type: TransactionType,
    pub account_id: String,
    pub target_account_id: Option<String>,
    pub status: Option<TransactionStatus>,
    #[serde(default)]
    pub notes: String,
    #[serde(default)]
    pub mode: RecurrenceMode,
    pub installment_count: Option<u32>,
}

/// Partial patch applied when editing an existing (or projected) transaction.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateTransactionPatch {
    pub name: Option<String>,
    pub category: Option<String>,
    pub amount_cents: Option<i64>,
    pub date: Option<String>,
    pub due_date: Option<String>,
    pub account_id: Option<String>,
    pub target_account_id: Option<String>,
    pub status: Option<TransactionStatus>,
    pub notes: Option<String>,
}

/// Payload for paying a credit card invoice (partial or full).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PayCardInvoiceInput {
    pub card_id: String,
    pub source_account_id: String,
    pub amount_cents: i64,
    pub payment_date: String,
    pub invoice_due_date: String,
    #[serde(default)]
    pub notes: String,
    #[serde(default)]
    pub negative_balance_confirmed: bool,
}

/// Application service orchestrating validated writes against [`SqliteDatabase`].
///
/// Notice the lifetime `'a`: `FinanceService` borrows the database mutably only for
/// the duration of a single command rather than cloning or owning the connection.
pub struct FinanceService<'a> {
    db: &'a mut SqliteDatabase,
    device_id: &'a str,
}

impl<'a> FinanceService<'a> {
    pub fn new(db: &'a mut SqliteDatabase, device_id: &'a str) -> Self {
        Self { db, device_id }
    }

    /// Creates or updates a cash account or credit card.
    pub fn save_account(&mut self, input: CreateAccountInput) -> CoreResult<FinanceAccount> {
        let name = input.name.trim().to_string();
        if name.is_empty() {
            return Err(CoreError::Validation(
                "Informe o nome da conta ou cartão.".into(),
            ));
        }

        let parsed_kind = AccountKind::parse_canonical(&input.kind);
        let existing = self
            .db
            .list_accounts(true)?
            .into_iter()
            .find(|a| input.id.as_deref() == Some(a.id.as_str()));

        let kind = existing.as_ref().map(|a| a.kind).unwrap_or(parsed_kind);
        let is_card = kind.is_card();
        let now = now_millis();

        let account = FinanceAccount {
            id: existing
                .as_ref()
                .map(|a| a.id.clone())
                .or(input.id)
                .unwrap_or_else(|| format!("acc_{}", short_id())),
            name,
            kind,
            opening_balance_cents: if is_card {
                0
            } else {
                input.opening_balance_cents
            },
            credit_limit_cents: if is_card {
                input.credit_limit_cents.max(0)
            } else {
                0
            },
            closing_day: input.closing_day.clamp(1, 28),
            due_day: input.due_day.clamp(1, 28),
            archived: existing.as_ref().map(|a| a.archived).unwrap_or(false),
            card_brand: if is_card {
                input
                    .card_brand
                    .or_else(|| existing.as_ref().and_then(|a| a.card_brand))
            } else {
                None
            },
            last_four_digits: if is_card {
                sanitize_last_four_digits(input.last_four_digits.as_deref())
            } else {
                None
            },
            card_style: if is_card {
                input
                    .card_style
                    .or_else(|| existing.as_ref().and_then(|a| a.card_style.clone()))
            } else {
                None
            },
            updated_at: now,
            deleted_at: None,
            origin_device_id: self.device_id.to_string(),
            vector_clock: tick_clock(
                existing
                    .as_ref()
                    .map(|a| &a.vector_clock)
                    .unwrap_or(&VectorClock::new()),
                self.device_id,
            ),
        };

        self.db.upsert_account(&account)?;
        Ok(account)
    }

    /// Deletes an account or credit card while preserving historical spending integrity:
    /// - Removes active monthly recurrence rules referencing this account/card so no future virtual rows appear.
    /// - Removes transactions in future months (`> current_month`) and unpaid (`Pending`/`Planned`) rows in `current_month`.
    /// - Preserves past-month transactions (`< current_month`) and already-paid rows in `current_month`.
    pub fn delete_account(
        &mut self,
        account_id: &str,
        reference_month_key: Option<&str>,
    ) -> CoreResult<()> {
        let now = now_millis();
        let current_month = reference_month_key
            .map(String::from)
            .unwrap_or_else(current_month_key);

        let accounts = self.db.list_accounts(true)?;
        let transactions = self.db.list_transactions(true)?;
        let recurrences = self.db.list_recurrences(true)?;
        let existing = accounts.iter().find(|a| a.id == account_id);

        // 1. Delete recurrences belonging to this account/card.
        for rule in &recurrences {
            if rule.deleted_at.is_some() {
                continue;
            }
            if let Ok(tpl) =
                serde_json::from_str::<RecurrenceTemplate>(&rule.transaction_template_json)
            {
                if tpl.account_id == account_id
                    || tpl.target_account_id.as_deref() == Some(account_id)
                {
                    self.db.delete_recurrence(
                        &rule.id,
                        &TombstoneRecord {
                            entity_type: "recurrence".to_string(),
                            entity_id: rule.id.clone(),
                            deleted_at: now,
                            origin_device_id: self.device_id.to_string(),
                            vector_clock: tick_clock(&rule.vector_clock, self.device_id),
                        },
                    )?;
                }
            }
        }

        // 2. Delete future transactions and unpaid current-month transactions.
        let to_delete: Vec<&FinanceTransaction> = transactions
            .iter()
            .filter(|tx| {
                if tx.deleted_at.is_some() {
                    return false;
                }
                let belongs = tx.account_id == account_id
                    || tx.target_account_id.as_deref() == Some(account_id);
                if !belongs {
                    return false;
                }
                let tx_month = to_month_key(if tx.tx_type == TransactionType::CardPayment {
                    &tx.date
                } else {
                    &tx.due_date
                });
                tx_month.as_str() > current_month.as_str()
                    || (tx_month == current_month && tx.status != TransactionStatus::Paid)
            })
            .collect();

        if !to_delete.is_empty() {
            let ids: Vec<String> = to_delete.iter().map(|t| t.id.clone()).collect();
            let tombstones: Vec<TombstoneRecord> = to_delete
                .iter()
                .map(|t| TombstoneRecord {
                    entity_type: "transaction".to_string(),
                    entity_id: t.id.clone(),
                    deleted_at: now,
                    origin_device_id: self.device_id.to_string(),
                    vector_clock: tick_clock(&t.vector_clock, self.device_id),
                })
                .collect();
            self.db.delete_transactions(&ids, &tombstones)?;
        }

        // 3. Delete the account/card itself and leave a tombstone.
        let tombstone = TombstoneRecord {
            entity_type: "account".to_string(),
            entity_id: account_id.to_string(),
            deleted_at: now,
            origin_device_id: self.device_id.to_string(),
            vector_clock: tick_clock(
                existing
                    .map(|a| &a.vector_clock)
                    .unwrap_or(&VectorClock::new()),
                self.device_id,
            ),
        };
        self.db.delete_account(account_id, &tombstone)?;
        Ok(())
    }

    /// Creates a single transaction, an infinite monthly recurrence rule, or a `2..=60` installment group.
    pub fn create_transactions(
        &mut self,
        input: CreateTransactionInput,
    ) -> CoreResult<Vec<FinanceTransaction>> {
        let name = input.name.trim().to_string();
        if name.is_empty() {
            return Err(CoreError::Validation(
                "Informe a descrição do lançamento.".into(),
            ));
        }
        if input.amount_cents <= 0 {
            return Err(CoreError::Validation(
                "Informe um valor maior que zero.".into(),
            ));
        }
        if input.tx_type == TransactionType::Transfer
            && input
                .target_account_id
                .as_deref()
                .map(|t| t.is_empty() || t == input.account_id)
                .unwrap_or(true)
        {
            return Err(CoreError::Validation(
                "Selecione uma conta de destino diferente da origem.".into(),
            ));
        }

        let accounts = self.db.list_accounts(false)?;
        let account = accounts
            .iter()
            .find(|a| a.id == input.account_id)
            .ok_or_else(|| CoreError::NotFound("Conta ou cartão não encontrado.".into()))?;

        let base_due_date = input.due_date.clone().unwrap_or_else(|| {
            if account.kind.is_card() {
                resolve_card_invoice_due_date(&input.date, account.closing_day, account.due_day)
            } else {
                input.date.clone()
            }
        });

        let now = now_millis();
        let notes = input.notes.trim().to_string();
        let target_acc = if input.tx_type == TransactionType::Transfer {
            input.target_account_id.clone()
        } else {
            None
        };

        // Case 1: True infinite monthly recurrence (stores 1 rule + initial month row).
        if input.mode == RecurrenceMode::Recurring {
            let rule_id = format!("rec_{}", short_id());
            let day_of_month = input
                .date
                .split('-')
                .nth(2)
                .and_then(|d| d.parse::<u32>().ok())
                .unwrap_or(1);
            let due_day_of_month = base_due_date
                .split('-')
                .nth(2)
                .and_then(|d| d.parse::<u32>().ok())
                .unwrap_or(day_of_month);

            let tpl = RecurrenceTemplate {
                name: name.clone(),
                category: input.category.clone(),
                amount_cents: input.amount_cents,
                tx_type: input.tx_type,
                account_id: input.account_id.clone(),
                target_account_id: target_acc.clone(),
                notes: notes.clone(),
                day_of_month,
                due_day_of_month,
                excluded_months: Vec::new(),
            };

            let rule = FinanceRecurrence {
                id: rule_id.clone(),
                transaction_template_json: serde_json::to_string(&tpl)?,
                frequency: "monthly".to_string(),
                status: "active".to_string(),
                starts_on: base_due_date.clone(),
                ends_on: None,
                updated_at: now,
                deleted_at: None,
                origin_device_id: self.device_id.to_string(),
                vector_clock: tick_clock(&VectorClock::new(), self.device_id),
            };
            self.db.upsert_recurrence(&rule)?;

            let first_tx = FinanceTransaction {
                id: format!("tx_{}", short_id()),
                name,
                category: input.category,
                amount_cents: input.amount_cents,
                date: input.date,
                due_date: base_due_date,
                tx_type: input.tx_type,
                account_id: input.account_id,
                target_account_id: target_acc,
                status: input.status.unwrap_or(TransactionStatus::Paid),
                notes,
                recurrence: "monthly".to_string(),
                series_id: Some(rule_id),
                installment_group_id: None,
                installment_number: 1,
                installment_count: 1,
                projected: false,
                updated_at: now,
                deleted_at: None,
                origin_device_id: self.device_id.to_string(),
                vector_clock: tick_clock(&VectorClock::new(), self.device_id),
            };
            self.db.upsert_transactions(std::slice::from_ref(&first_tx))?;
            return Ok(vec![first_tx]);
        }

        // Case 2: Single transaction or installment schedule (`2..=60` linked rows).
        let count = if input.mode == RecurrenceMode::Installment {
            input.installment_count.unwrap_or(2).clamp(2, 60)
        } else {
            1
        };
        let group_id = if input.mode == RecurrenceMode::Installment {
            Some(format!("inst_{}", short_id()))
        } else {
            None
        };

        let mut created = Vec::with_capacity(count as usize);
        for i in 0..count {
            let tx_date = if i == 0 {
                input.date.clone()
            } else {
                add_months_to_iso_date(&input.date, i as i32)
            };
            let tx_due = if i == 0 {
                base_due_date.clone()
            } else {
                add_months_to_iso_date(&base_due_date, i as i32)
            };
            created.push(FinanceTransaction {
                id: format!("tx_{}", short_id()),
                name: name.clone(),
                category: input.category.clone(),
                amount_cents: input.amount_cents,
                date: tx_date,
                due_date: tx_due,
                tx_type: input.tx_type,
                account_id: input.account_id.clone(),
                target_account_id: target_acc.clone(),
                status: if i == 0 {
                    input.status.unwrap_or(TransactionStatus::Paid)
                } else {
                    TransactionStatus::Planned
                },
                notes: notes.clone(),
                recurrence: "none".to_string(),
                series_id: None,
                installment_group_id: group_id.clone(),
                installment_number: if input.mode == RecurrenceMode::Installment {
                    i + 1
                } else {
                    1
                },
                installment_count: if input.mode == RecurrenceMode::Installment {
                    count
                } else {
                    1
                },
                projected: false,
                updated_at: now,
                deleted_at: None,
                origin_device_id: self.device_id.to_string(),
                vector_clock: tick_clock(&VectorClock::new(), self.device_id),
            });
        }

        self.db.upsert_transactions(&created)?;
        Ok(created)
    }

    /// Updates a transaction (or materializes a virtual projected recurrence) with `OnlyThis` or `ThisAndFuture` scope.
    ///
    /// Recalculates `due_date` automatically whenever `date` or `account_id` changes (including
    /// credit card invoice cycle math) so Ledger, Fixed/Agenda, and Card Invoices stay in sync.
    pub fn update_transaction(
        &mut self,
        target: &FinanceTransaction,
        patch: UpdateTransactionPatch,
        scope: EditScope,
    ) -> CoreResult<()> {
        let now = now_millis();
        let accounts = self.db.list_accounts(false)?;

        let next_name = patch
            .name
            .as_deref()
            .map(str::trim)
            .map(String::from)
            .unwrap_or_else(|| target.name.clone());
        if next_name.is_empty() {
            return Err(CoreError::Validation(
                "Informe a descrição do lançamento.".into(),
            ));
        }

        let next_date = patch.date.clone().unwrap_or_else(|| target.date.clone());
        let next_account_id = patch
            .account_id
            .clone()
            .unwrap_or_else(|| target.account_id.clone());

        // Keep `due_date` synchronized when the user edits `date` or changes payment method.
        let next_due_date = if let Some(ref explicit_due) = patch.due_date {
            explicit_due.clone()
        } else if target.tx_type == TransactionType::CardPayment {
            target.due_date.clone()
        } else if patch.date.is_some() || patch.account_id.is_some() {
            match accounts.iter().find(|a| a.id == next_account_id) {
                Some(acc) if acc.kind.is_card() => {
                    resolve_card_invoice_due_date(&next_date, acc.closing_day, acc.due_day)
                }
                _ => next_date.clone(),
            }
        } else {
            target.due_date.clone()
        };

        let next_target_account_id = match target.tx_type {
            TransactionType::Transfer => patch
                .target_account_id
                .clone()
                .or_else(|| target.target_account_id.clone()),
            TransactionType::CardPayment => target.target_account_id.clone(),
            _ => None,
        };

        let materialized = FinanceTransaction {
            id: if target.projected {
                format!("tx_{}", short_id())
            } else {
                target.id.clone()
            },
            name: next_name,
            category: patch
                .category
                .clone()
                .unwrap_or_else(|| target.category.clone()),
            amount_cents: patch.amount_cents.unwrap_or(target.amount_cents),
            date: next_date,
            due_date: next_due_date,
            tx_type: target.tx_type,
            account_id: next_account_id,
            target_account_id: next_target_account_id,
            status: patch.status.unwrap_or(target.status),
            notes: patch
                .notes
                .as_deref()
                .map(|n| n.trim().to_string())
                .unwrap_or_else(|| target.notes.clone()),
            recurrence: target.recurrence.clone(),
            series_id: target.series_id.clone(),
            installment_group_id: target.installment_group_id.clone(),
            installment_number: target.installment_number,
            installment_count: target.installment_count,
            projected: false,
            updated_at: now,
            deleted_at: None,
            origin_device_id: self.device_id.to_string(),
            vector_clock: tick_clock(&target.vector_clock, self.device_id),
        };

        // Guard transfer integrity on edits too: origin and destination must always differ.
        if materialized.amount_cents <= 0 {
            return Err(CoreError::Validation(
                "Informe um valor maior que zero.".into(),
            ));
        }
        if materialized.tx_type == TransactionType::Transfer
            && materialized
                .target_account_id
                .as_deref()
                .map(|t| t.is_empty() || t == materialized.account_id)
                .unwrap_or(true)
        {
            return Err(CoreError::Validation(
                "Selecione uma conta de destino diferente da origem.".into(),
            ));
        }

        // If a virtual recurring occurrence was moved to a different month, exclude its original
        // month from the recurrence template so the unedited ghost copy does not reappear.
        let original_due_month = to_month_key(&target.due_date);
        let updated_due_month = to_month_key(&materialized.due_date);
        if target.projected && original_due_month != updated_due_month {
            if let Some(ref series_id) = target.series_id {
                if let Some(mut rule) = self
                    .db
                    .list_recurrences(false)?
                    .into_iter()
                    .find(|r| &r.id == series_id)
                {
                    if let Ok(mut tpl) =
                        serde_json::from_str::<RecurrenceTemplate>(&rule.transaction_template_json)
                    {
                        if !tpl.excluded_months.contains(&original_due_month) {
                            tpl.excluded_months.push(original_due_month);
                            rule.transaction_template_json = serde_json::to_string(&tpl)?;
                            rule.updated_at = now;
                            rule.origin_device_id = self.device_id.to_string();
                            rule.vector_clock = tick_clock(&rule.vector_clock, self.device_id);
                            self.db.upsert_recurrence(&rule)?;
                        }
                    }
                }
            }
        }

        if scope == EditScope::OnlyThis
            || (target.series_id.is_none() && target.installment_group_id.is_none())
        {
            self.db
                .upsert_transactions(std::slice::from_ref(&materialized))?;
            return Ok(());
        }

        let new_day_of_month = materialized
            .date
            .split('-')
            .nth(2)
            .and_then(|d| d.parse::<u32>().ok())
            .unwrap_or(1);
        let new_due_day_of_month = materialized
            .due_date
            .split('-')
            .nth(2)
            .and_then(|d| d.parse::<u32>().ok())
            .unwrap_or(new_day_of_month);
        let effective_account = accounts.iter().find(|a| a.id == materialized.account_id);

        let all = self.db.list_transactions(false)?;
        let mut to_update = vec![materialized.clone()];

        for tx in all {
            if tx.id == target.id {
                continue;
            }
            let same_series = (target.series_id.is_some() && tx.series_id == target.series_id)
                || (target.installment_group_id.is_some()
                    && tx.installment_group_id == target.installment_group_id);
            if same_series && tx.due_date > target.due_date {
                let mut updated = tx.clone();
                if let Some(ref n) = patch.name {
                    updated.name = n.trim().to_string();
                }
                if let Some(ref c) = patch.category {
                    updated.category = c.clone();
                }
                if let Some(a) = patch.amount_cents {
                    updated.amount_cents = a;
                }
                if let Some(ref acc) = patch.account_id {
                    updated.account_id = acc.clone();
                }
                if updated.tx_type == TransactionType::Transfer {
                    if let Some(ref tgt) = patch.target_account_id {
                        updated.target_account_id = Some(tgt.clone());
                    }
                }
                if let Some(ref notes) = patch.notes {
                    updated.notes = notes.trim().to_string();
                }
                if patch.date.is_some() || patch.account_id.is_some() {
                    let tx_month = to_month_key(&updated.date);
                    updated.date = clamp_date_in_month(&tx_month, new_day_of_month);
                    updated.due_date = match effective_account {
                        Some(acc) if acc.kind.is_card() => resolve_card_invoice_due_date(
                            &updated.date,
                            acc.closing_day,
                            acc.due_day,
                        ),
                        _ => updated.date.clone(),
                    };
                }
                updated.updated_at = now;
                updated.origin_device_id = self.device_id.to_string();
                updated.vector_clock = tick_clock(&tx.vector_clock, self.device_id);
                to_update.push(updated);
            }
        }
        self.db.upsert_transactions(&to_update)?;

        // Update the underlying recurrence template so future virtual projections reflect the edit.
        if let Some(ref series_id) = target.series_id {
            if let Some(mut rule) = self
                .db
                .list_recurrences(false)?
                .into_iter()
                .find(|r| &r.id == series_id)
            {
                if let Ok(mut tpl) =
                    serde_json::from_str::<RecurrenceTemplate>(&rule.transaction_template_json)
                {
                    if let Some(ref n) = patch.name {
                        tpl.name = n.trim().to_string();
                    }
                    if let Some(ref c) = patch.category {
                        tpl.category = c.clone();
                    }
                    if let Some(a) = patch.amount_cents {
                        tpl.amount_cents = a;
                    }
                    if let Some(ref acc) = patch.account_id {
                        tpl.account_id = acc.clone();
                    }
                    if tpl.tx_type == TransactionType::Transfer {
                        if let Some(ref tgt) = patch.target_account_id {
                            tpl.target_account_id = Some(tgt.clone());
                        }
                    }
                    if let Some(ref notes) = patch.notes {
                        tpl.notes = notes.trim().to_string();
                    }
                    if patch.date.is_some() || patch.account_id.is_some() {
                        tpl.day_of_month = new_day_of_month;
                        tpl.due_day_of_month = new_due_day_of_month;
                    }
                    rule.transaction_template_json = serde_json::to_string(&tpl)?;
                    rule.updated_at = now;
                    rule.origin_device_id = self.device_id.to_string();
                    rule.vector_clock = tick_clock(&rule.vector_clock, self.device_id);
                    self.db.upsert_recurrence(&rule)?;
                }
            }
        }
        Ok(())
    }

    /// Deletes a transaction (or projected recurrence occurrence) with `OnlyThis` / `ThisAndFuture` scope.
    pub fn delete_transaction(
        &mut self,
        target: &FinanceTransaction,
        scope: EditScope,
    ) -> CoreResult<()> {
        let now = now_millis();
        let mk = to_month_key(&target.due_date);

        if let Some(ref series_id) = target.series_id {
            if let Some(mut rule) = self
                .db
                .list_recurrences(false)?
                .into_iter()
                .find(|r| &r.id == series_id)
            {
                if scope == EditScope::ThisAndFuture {
                    let prev_month = add_months_to_key(&mk, -1);
                    if prev_month < to_month_key(&rule.starts_on) {
                        self.db.delete_recurrence(
                            &rule.id,
                            &TombstoneRecord {
                                entity_type: "recurrence".to_string(),
                                entity_id: rule.id.clone(),
                                deleted_at: now,
                                origin_device_id: self.device_id.to_string(),
                                vector_clock: tick_clock(&rule.vector_clock, self.device_id),
                            },
                        )?;
                    } else {
                        rule.ends_on = Some(format!("{}-28", prev_month));
                        rule.updated_at = now;
                        rule.origin_device_id = self.device_id.to_string();
                        rule.vector_clock = tick_clock(&rule.vector_clock, self.device_id);
                        self.db.upsert_recurrence(&rule)?;
                    }
                } else if let Ok(mut tpl) =
                    serde_json::from_str::<RecurrenceTemplate>(&rule.transaction_template_json)
                {
                    if !tpl.excluded_months.contains(&mk) {
                        tpl.excluded_months.push(mk);
                    }
                    rule.transaction_template_json = serde_json::to_string(&tpl)?;
                    rule.updated_at = now;
                    rule.origin_device_id = self.device_id.to_string();
                    rule.vector_clock = tick_clock(&rule.vector_clock, self.device_id);
                    self.db.upsert_recurrence(&rule)?;
                }
            }
        }

        let all = self.db.list_transactions(false)?;
        let victims: Vec<FinanceTransaction> = if scope == EditScope::ThisAndFuture
            && (target.series_id.is_some() || target.installment_group_id.is_some())
        {
            all.into_iter()
                .filter(|t| {
                    let same = (target.series_id.is_some() && t.series_id == target.series_id)
                        || (target.installment_group_id.is_some()
                            && t.installment_group_id == target.installment_group_id);
                    same && t.due_date >= target.due_date
                })
                .collect()
        } else if target.projected {
            Vec::new()
        } else {
            vec![target.clone()]
        };

        if !victims.is_empty() {
            let ids: Vec<String> = victims.iter().map(|v| v.id.clone()).collect();
            let tombstones: Vec<TombstoneRecord> = victims
                .iter()
                .map(|v| TombstoneRecord {
                    entity_type: "transaction".to_string(),
                    entity_id: v.id.clone(),
                    deleted_at: now,
                    origin_device_id: self.device_id.to_string(),
                    vector_clock: tick_clock(&v.vector_clock, self.device_id),
                })
                .collect();
            self.db.delete_transactions(&ids, &tombstones)?;
        }
        Ok(())
    }

    /// Toggles a transaction between `Paid` and `Pending`, automatically materializing virtual rows.
    pub fn toggle_transaction_paid(&mut self, target: &FinanceTransaction) -> CoreResult<()> {
        let next = if target.status == TransactionStatus::Paid {
            TransactionStatus::Pending
        } else {
            TransactionStatus::Paid
        };
        self.update_transaction(
            target,
            UpdateTransactionPatch {
                status: Some(next),
                ..Default::default()
            },
            EditScope::OnlyThis,
        )
    }

    /// Registers a partial or full credit card invoice payment from a cash account.
    pub fn pay_card_invoice(&mut self, input: PayCardInvoiceInput) -> CoreResult<FinanceTransaction> {
        let accounts = self.db.list_accounts(false)?;
        let transactions = self.db.list_transactions(false)?;

        let card = accounts
            .iter()
            .find(|a| a.id == input.card_id && a.kind.is_card())
            .ok_or_else(|| CoreError::NotFound("Cartão não encontrado.".into()))?;
        let source = accounts
            .iter()
            .find(|a| a.id == input.source_account_id && !a.kind.is_card());

        let check = validate_invoice_payment(source, input.amount_cents, &transactions);
        if !check.is_valid {
            return Err(CoreError::Validation(
                check.error.unwrap_or_else(|| "Pagamento inválido.".into()),
            ));
        }
        if check.requires_negative_balance_confirmation && !input.negative_balance_confirmed {
            return Err(CoreError::NegativeBalanceConfirmationRequired);
        }

        let now = now_millis();
        let payment = FinanceTransaction {
            id: format!("pay_{}", short_id()),
            name: format!("Pagamento fatura {}", card.name),
            category: "Outros".to_string(),
            amount_cents: input.amount_cents,
            date: input.payment_date,
            due_date: input.invoice_due_date,
            tx_type: TransactionType::CardPayment,
            account_id: input.source_account_id,
            target_account_id: Some(card.id.clone()),
            status: TransactionStatus::Paid,
            notes: input.notes.trim().to_string(),
            recurrence: "none".to_string(),
            series_id: None,
            installment_group_id: None,
            installment_number: 1,
            installment_count: 1,
            projected: false,
            updated_at: now,
            deleted_at: None,
            origin_device_id: self.device_id.to_string(),
            vector_clock: tick_clock(&VectorClock::new(), self.device_id),
        };
        self.db
            .upsert_transactions(std::slice::from_ref(&payment))?;
        Ok(payment)
    }

    /// Creates or updates a monthly spending ceiling for a category.
    pub fn save_budget(
        &mut self,
        id: Option<String>,
        category: String,
        limit_cents: i64,
    ) -> CoreResult<FinanceBudget> {
        if limit_cents <= 0 {
            return Err(CoreError::Validation(
                "Informe um limite mensal maior que zero.".into(),
            ));
        }
        let existing = self
            .db
            .list_budgets(false)?
            .into_iter()
            .find(|b| id.as_deref() == Some(b.id.as_str()) || b.category == category);
        let now = now_millis();
        let budget = FinanceBudget {
            id: existing
                .as_ref()
                .map(|b| b.id.clone())
                .or(id)
                .unwrap_or_else(|| format!("bud_{}", short_id())),
            category,
            limit_cents,
            updated_at: now,
            deleted_at: None,
            origin_device_id: self.device_id.to_string(),
            vector_clock: tick_clock(
                existing
                    .as_ref()
                    .map(|b| &b.vector_clock)
                    .unwrap_or(&VectorClock::new()),
                self.device_id,
            ),
        };
        self.db.upsert_budget(&budget)?;
        Ok(budget)
    }

    /// Deletes a monthly category budget and writes a tombstone.
    pub fn delete_budget(&mut self, budget_id: &str) -> CoreResult<()> {
        let existing = self
            .db
            .list_budgets(true)?
            .into_iter()
            .find(|b| b.id == budget_id);
        let tombstone = TombstoneRecord {
            entity_type: "budget".to_string(),
            entity_id: budget_id.to_string(),
            deleted_at: now_millis(),
            origin_device_id: self.device_id.to_string(),
            vector_clock: tick_clock(
                existing
                    .as_ref()
                    .map(|b| &b.vector_clock)
                    .unwrap_or(&VectorClock::new()),
                self.device_id,
            ),
        };
        self.db.delete_budget(budget_id, &tombstone)
    }
}

fn short_id() -> String {
    Uuid::new_v4().simple().to_string()[..12].to_string()
}
