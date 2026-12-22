//! End-to-end integration tests for `saldo-core`.
//!
//! These tests exercise the full stack inside pure Rust: SQLite persistence,
//! infinite monthly recurrences, cumulative month projections, credit card
//! invoice lifecycle (`Empty` -> `Open` -> `Partial` -> `Paid`), historical-safe
//! account deletion, multi-month analytics ranges, local queries, voice parsing,
//! and E2EE multi-device snapshot syncing.

use saldo_app_lib::core::domain::{EditScope, RecurrenceMode, TransactionStatus, TransactionType};
use saldo_app_lib::core::error::CoreError;
use saldo_app_lib::core::finance::{
    answer_local_query, compute_analytics_range, compute_card_invoice_summary,
    compute_cash_account_overview, expand_transactions_through_month, CardInvoiceStatus,
    CreateAccountInput, CreateTransactionInput, FinanceService, PayCardInvoiceInput,
};
use saldo_app_lib::core::storage::SqliteDatabase;
use saldo_app_lib::core::sync::{SyncCipher, SyncSnapshotStore, SyncSnapshotV3};

fn create_sample_db() -> (SqliteDatabase, String, String) {
    let mut db = SqliteDatabase::open_in_memory().unwrap();
    let mut svc = FinanceService::new(&mut db, "desktop-1");

    let itau = svc
        .save_account(CreateAccountInput {
            id: None,
            name: "Itaú".into(),
            kind: "account".into(),
            opening_balance_cents: 1_000_000, // R$ 10.000,00
            credit_limit_cents: 0,
            closing_day: 1,
            due_day: 10,
            card_brand: None,
            last_four_digits: None,
            card_style: None,
        })
        .unwrap();

    let black = svc
        .save_account(CreateAccountInput {
            id: None,
            name: "Itaú Black".into(),
            kind: "card".into(),
            opening_balance_cents: 0,
            credit_limit_cents: 1_500_000, // R$ 15.000,00
            closing_day: 25,
            due_day: 5,
            card_brand: None,
            last_four_digits: Some("4821".into()),
            card_style: None,
        })
        .unwrap();

    (db, itau.id, black.id)
}

#[test]
fn infinite_monthly_recurrence_projects_forward_and_supports_scoped_delete() {
    let (mut db, itau_id, _) = create_sample_db();
    {
        let mut svc = FinanceService::new(&mut db, "desktop-1");
        svc.create_transactions(CreateTransactionInput {
            name: "Aluguel".into(),
            category: "Moradia".into(),
            amount_cents: 240_000,
            date: "2026-12-10".into(),
            due_date: None,
            tx_type: TransactionType::Expense,
            account_id: itau_id.clone(),
            target_account_id: None,
            status: Some(TransactionStatus::Pending),
            notes: "".into(),
            mode: RecurrenceMode::Recurring,
            installment_count: None,
        })
        .unwrap();
    }

    // Stored table contains only 1 initial row + 1 recurrence rule (NOT 24 duplicate rows!).
    assert_eq!(db.list_transactions(false).unwrap().len(), 1);
    assert_eq!(db.list_recurrences(false).unwrap().len(), 1);

    // Expanding through March 2027 projects Dec, Jan, Feb, Mar (4 total occurrences).
    let expanded = expand_transactions_through_month(
        &db.list_transactions(false).unwrap(),
        &db.list_recurrences(false).unwrap(),
        "2027-03",
    );
    assert_eq!(expanded.len(), 4);

    // Cumulative cash overview in Feb 2027 reflects Dec + Jan + Feb (-7.200,00 from R$ 10.000,00).
    let itau = db
        .list_accounts(false)
        .unwrap()
        .into_iter()
        .find(|a| a.id == itau_id)
        .unwrap();
    let feb_overview = compute_cash_account_overview(&itau, &expanded, "2027-02", "2026-12");
    assert_eq!(feb_overview.projected_balance_cents, 280_000);

    // Deleting ONLY January 2027 skips Jan while preserving Dec, Feb, Mar.
    let jan_proj = expanded
        .iter()
        .find(|t| t.due_date.starts_with("2027-01"))
        .unwrap()
        .clone();
    {
        let mut svc = FinanceService::new(&mut db, "desktop-1");
        svc.delete_transaction(&jan_proj, EditScope::OnlyThis)
            .unwrap();
    }
    let after_skip = expand_transactions_through_month(
        &db.list_transactions(false).unwrap(),
        &db.list_recurrences(false).unwrap(),
        "2027-03",
    );
    assert_eq!(after_skip.len(), 3);
    assert!(!after_skip.iter().any(|t| t.due_date.starts_with("2027-01")));
}

#[test]
fn credit_card_invoice_tracks_open_partial_paid_and_payment_history() {
    let (mut db, itau_id, card_id) = create_sample_db();
    {
        let mut svc = FinanceService::new(&mut db, "desktop-1");
        svc.create_transactions(CreateTransactionInput {
            name: "Supermercado".into(),
            category: "Alimentação".into(),
            amount_cents: 100_000, // R$ 1.000,00
            date: "2026-11-10".into(),
            due_date: Some("2026-12-05".into()),
            tx_type: TransactionType::Expense,
            account_id: card_id.clone(),
            target_account_id: None,
            status: Some(TransactionStatus::Pending),
            notes: "".into(),
            mode: RecurrenceMode::Single,
            installment_count: None,
        })
        .unwrap();
    }

    let card = db
        .list_accounts(false)
        .unwrap()
        .into_iter()
        .find(|a| a.id == card_id)
        .unwrap();

    // Initially OPEN with R$ 1.000,00 remaining.
    let open = compute_card_invoice_summary(&card, &db.list_transactions(false).unwrap(), "2026-12");
    assert_eq!(open.invoice_status, CardInvoiceStatus::Open);
    assert_eq!(open.remaining_cents, 100_000);

    // Partial payment of R$ 400,00 -> status becomes PARTIAL with R$ 600,00 still open.
    {
        let mut svc = FinanceService::new(&mut db, "desktop-1");
        svc.pay_card_invoice(PayCardInvoiceInput {
            card_id: card_id.clone(),
            source_account_id: itau_id.clone(),
            amount_cents: 40_000,
            payment_date: "2026-12-02".into(),
            invoice_due_date: "2026-12-05".into(),
            notes: "Parcial".into(),
            negative_balance_confirmed: false,
        })
        .unwrap();
    }
    let partial =
        compute_card_invoice_summary(&card, &db.list_transactions(false).unwrap(), "2026-12");
    assert_eq!(partial.invoice_status, CardInvoiceStatus::Partial);
    assert_eq!(partial.paid_cents, 40_000);
    assert_eq!(partial.remaining_cents, 60_000);
    assert_eq!(partial.payments.len(), 1);

    // Remaining R$ 600,00 -> status becomes PAID with 2 visible payment records.
    {
        let mut svc = FinanceService::new(&mut db, "desktop-1");
        svc.pay_card_invoice(PayCardInvoiceInput {
            card_id: card_id.clone(),
            source_account_id: itau_id.clone(),
            amount_cents: 60_000,
            payment_date: "2026-12-05".into(),
            invoice_due_date: "2026-12-05".into(),
            notes: "Quitação".into(),
            negative_balance_confirmed: false,
        })
        .unwrap();
    }
    let paid = compute_card_invoice_summary(&card, &db.list_transactions(false).unwrap(), "2026-12");
    assert_eq!(paid.invoice_status, CardInvoiceStatus::Paid);
    assert_eq!(paid.remaining_cents, 0);
    assert_eq!(paid.payments.len(), 2);

    // Attempting an overdraft payment without confirmation returns safety error.
    let mut svc = FinanceService::new(&mut db, "desktop-1");
    let err = svc
        .pay_card_invoice(PayCardInvoiceInput {
            card_id,
            source_account_id: itau_id,
            amount_cents: 5_000_000,
            payment_date: "2026-12-06".into(),
            invoice_due_date: "2026-12-05".into(),
            notes: "".into(),
            negative_balance_confirmed: false,
        })
        .unwrap_err();
    assert!(matches!(err, CoreError::NegativeBalanceConfirmationRequired));
}

#[test]
fn deleting_account_keeps_past_and_paid_current_month_but_deletes_future_and_unpaid() {
    let (mut db, itau_id, _) = create_sample_db();
    {
        let mut svc = FinanceService::new(&mut db, "desktop-1");
        // Past month (keep)
        svc.create_transactions(CreateTransactionInput {
            name: "Jantar Nov".into(),
            category: "Alimentação".into(),
            amount_cents: 10_000,
            date: "2026-11-15".into(),
            due_date: None,
            tx_type: TransactionType::Expense,
            account_id: itau_id.clone(),
            target_account_id: None,
            status: Some(TransactionStatus::Paid),
            notes: "".into(),
            mode: RecurrenceMode::Single,
            installment_count: None,
        })
        .unwrap();
        // Current month PAID (keep)
        svc.create_transactions(CreateTransactionInput {
            name: "Almoço Dez Pago".into(),
            category: "Alimentação".into(),
            amount_cents: 5_000,
            date: "2026-12-04".into(),
            due_date: None,
            tx_type: TransactionType::Expense,
            account_id: itau_id.clone(),
            target_account_id: None,
            status: Some(TransactionStatus::Paid),
            notes: "".into(),
            mode: RecurrenceMode::Single,
            installment_count: None,
        })
        .unwrap();
        // Current month PENDING (delete)
        svc.create_transactions(CreateTransactionInput {
            name: "Conta Pendente Dez".into(),
            category: "Moradia".into(),
            amount_cents: 50_000,
            date: "2026-12-20".into(),
            due_date: None,
            tx_type: TransactionType::Expense,
            account_id: itau_id.clone(),
            target_account_id: None,
            status: Some(TransactionStatus::Pending),
            notes: "".into(),
            mode: RecurrenceMode::Single,
            installment_count: None,
        })
        .unwrap();
        // Future month (delete)
        svc.create_transactions(CreateTransactionInput {
            name: "Futura Jan".into(),
            category: "Compras".into(),
            amount_cents: 30_000,
            date: "2027-01-10".into(),
            due_date: None,
            tx_type: TransactionType::Expense,
            account_id: itau_id.clone(),
            target_account_id: None,
            status: Some(TransactionStatus::Planned),
            notes: "".into(),
            mode: RecurrenceMode::Single,
            installment_count: None,
        })
        .unwrap();

        svc.delete_account(&itau_id, Some("2026-12")).unwrap();
    }

    let remaining = db.list_transactions(false).unwrap();
    let names: Vec<&str> = remaining.iter().map(|t| t.name.as_str()).collect();
    assert_eq!(names, vec!["Jantar Nov", "Almoço Dez Pago"]);
}

#[test]
fn analytics_range_and_e2ee_sync_merge_across_two_devices() {
    let (mut desktop_db, itau_id, _) = create_sample_db();
    {
        let mut svc = FinanceService::new(&mut desktop_db, "desktop-1");
        svc.save_budget(None, "Moradia".into(), 250_000).unwrap();
        svc.create_transactions(CreateTransactionInput {
            name: "Aluguel".into(),
            category: "Moradia".into(),
            amount_cents: 240_000,
            date: "2026-10-10".into(),
            due_date: None,
            tx_type: TransactionType::Expense,
            account_id: itau_id,
            target_account_id: None,
            status: Some(TransactionStatus::Paid),
            notes: "".into(),
            mode: RecurrenceMode::Recurring,
            installment_count: None,
        })
        .unwrap();
    }

    // Verify 3-month range analytics (Oct–Dec 2026): 3 x R$ 2.400 = R$ 7.200 fixed.
    let expanded = expand_transactions_through_month(
        &desktop_db.list_transactions(false).unwrap(),
        &desktop_db.list_recurrences(false).unwrap(),
        "2026-12",
    );
    let report = compute_analytics_range(
        &expanded,
        &desktop_db.list_budgets(false).unwrap(),
        "2026-10",
        "2026-12",
    );
    assert_eq!(report.month_count, 3);
    assert_eq!(report.fixed_expense_cents, 720_000);
    assert_eq!(report.monthly_series.len(), 3);

    // Local query responds accurately.
    let answer = answer_local_query(
        "quanto gastei em moradia?",
        "2026-12",
        "2026-12",
        &desktop_db.list_accounts(false).unwrap(),
        &expanded,
        &desktop_db.list_budgets(false).unwrap(),
    );
    assert!(answer.lines[0].contains("2.400,00"));

    // Encrypt desktop snapshot with AES-256-GCM and merge into a fresh Mobile SQLite DB.
    let snapshot = SyncSnapshotStore::new(&mut desktop_db)
        .export_snapshot()
        .unwrap();
    let cipher = SyncCipher {
        default_memory_kib: 8192,
        default_iterations: 1,
        default_parallelism: 1,
    };
    let key = cipher.derive_new("minha-frase-mestre-saldo-2026").unwrap();
    let encrypted = cipher
        .encrypt(&serde_json::to_vec(&snapshot).unwrap(), &key)
        .unwrap();

    let mut mobile_db = SqliteDatabase::open_in_memory().unwrap();
    let mobile_key = cipher
        .derive_from_envelope("minha-frase-mestre-saldo-2026", &encrypted)
        .unwrap();
    let decrypted = cipher.decrypt(&encrypted, &mobile_key).unwrap();
    let remote: SyncSnapshotV3 = serde_json::from_slice(&decrypted).unwrap();
    let merge = SyncSnapshotStore::new(&mut mobile_db)
        .merge(&remote)
        .unwrap();

    assert!(merge.changed);
    assert_eq!(merge.conflicts, 0);
    assert_eq!(mobile_db.list_accounts(false).unwrap().len(), 2);
    assert_eq!(mobile_db.list_recurrences(false).unwrap().len(), 1);
    assert_eq!(mobile_db.list_budgets(false).unwrap().len(), 1);
}
