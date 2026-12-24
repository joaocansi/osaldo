//! Embedded SQLite repository backed by `rusqlite` (bundled SQLite).
//!
//! ## How Persistence Works
//! All accounts, transactions, monthly recurrence rules, category budgets, preferences,
//! tombstones, and sync metadata are persisted locally in a single SQLite file.
//! Using `rusqlite`'s `bundled` feature compiles SQLite directly into our binary, so
//! both Desktop (Linux/Windows/macOS) and Mobile (Android/iOS) behave identically without
//! relying on OS-provided SQLite versions.

use crate::core::domain::{
    AccountKind, CardBrand, ConflictRecord, FinanceAccount, FinanceBudget, FinanceRecurrence,
    FinanceTransaction, PreferenceRecord, TombstoneRecord, TransactionStatus, TransactionType,
    VectorClock,
};
use crate::core::error::CoreResult;
use rusqlite::{params, Connection, OptionalExtension};
use std::path::Path;

/// Thread-safe wrapper around a SQLite [`Connection`].
///
/// Notice `SqliteDatabase` owns the `Connection`. When shared across Tauri commands,
/// the host wraps it in a `std::sync::Mutex` so only one command mutates SQLite at a time.
pub struct SqliteDatabase {
    conn: Connection,
}

impl SqliteDatabase {
    /// Opens (or creates) a persistent SQLite database at `path` and runs schema migrations.
    pub fn open<P: AsRef<Path>>(path: P) -> CoreResult<Self> {
        let conn = Connection::open(path)?;
        let db = Self { conn };
        db.configure_pragmas()?;
        db.init_schema()?;
        Ok(db)
    }

    /// Creates a fast in-memory SQLite database — ideal for unit tests and ephemeral previews.
    pub fn open_in_memory() -> CoreResult<Self> {
        let conn = Connection::open_in_memory()?;
        let db = Self { conn };
        db.init_schema()?;
        Ok(db)
    }

    /// Enables Write-Ahead Logging (WAL), bounded auto-checkpointing, and foreign keys.
    /// Running a passive checkpoint on startup keeps the WAL compact across long-lived sessions.
    fn configure_pragmas(&self) -> CoreResult<()> {
        self.conn.execute_batch(
            "PRAGMA journal_mode = WAL;
             PRAGMA synchronous = NORMAL;
             PRAGMA wal_autocheckpoint = 100;
             PRAGMA wal_checkpoint(PASSIVE);
             PRAGMA foreign_keys = ON;",
        )?;
        Ok(())
    }

    /// Creates all required tables idempotently (`CREATE TABLE IF NOT EXISTS`).
    fn init_schema(&self) -> CoreResult<()> {
        self.conn.execute_batch(
            "CREATE TABLE IF NOT EXISTS accounts (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                kind TEXT NOT NULL,
                opening_balance_cents INTEGER NOT NULL DEFAULT 0,
                credit_limit_cents INTEGER NOT NULL DEFAULT 0,
                closing_day INTEGER NOT NULL DEFAULT 1,
                due_day INTEGER NOT NULL DEFAULT 10,
                archived INTEGER NOT NULL DEFAULT 0,
                card_brand TEXT,
                last_four_digits TEXT,
                card_style TEXT,
                updated_at INTEGER NOT NULL DEFAULT 0,
                deleted_at INTEGER,
                origin_device_id TEXT NOT NULL DEFAULT '',
                vector_clock_json TEXT NOT NULL DEFAULT '{}'
            );

            CREATE TABLE IF NOT EXISTS transactions (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                category TEXT NOT NULL,
                amount_cents INTEGER NOT NULL,
                date TEXT NOT NULL,
                due_date TEXT NOT NULL,
                tx_type TEXT NOT NULL,
                account_id TEXT NOT NULL,
                target_account_id TEXT,
                status TEXT NOT NULL,
                notes TEXT NOT NULL DEFAULT '',
                recurrence TEXT NOT NULL DEFAULT 'none',
                series_id TEXT,
                installment_group_id TEXT,
                installment_number INTEGER NOT NULL DEFAULT 1,
                installment_count INTEGER NOT NULL DEFAULT 1,
                updated_at INTEGER NOT NULL DEFAULT 0,
                deleted_at INTEGER,
                origin_device_id TEXT NOT NULL DEFAULT '',
                vector_clock_json TEXT NOT NULL DEFAULT '{}'
            );

            CREATE INDEX IF NOT EXISTS idx_tx_due_date ON transactions(due_date);
            CREATE INDEX IF NOT EXISTS idx_tx_account ON transactions(account_id);

            CREATE TABLE IF NOT EXISTS budgets (
                id TEXT PRIMARY KEY,
                category TEXT NOT NULL,
                limit_cents INTEGER NOT NULL,
                updated_at INTEGER NOT NULL DEFAULT 0,
                deleted_at INTEGER,
                origin_device_id TEXT NOT NULL DEFAULT '',
                vector_clock_json TEXT NOT NULL DEFAULT '{}'
            );

            CREATE TABLE IF NOT EXISTS recurrences (
                id TEXT PRIMARY KEY,
                transaction_template_json TEXT NOT NULL,
                frequency TEXT NOT NULL DEFAULT 'monthly',
                status TEXT NOT NULL DEFAULT 'active',
                starts_on TEXT NOT NULL,
                ends_on TEXT,
                updated_at INTEGER NOT NULL DEFAULT 0,
                deleted_at INTEGER,
                origin_device_id TEXT NOT NULL DEFAULT '',
                vector_clock_json TEXT NOT NULL DEFAULT '{}'
            );

            CREATE TABLE IF NOT EXISTS preferences (
                key TEXT PRIMARY KEY,
                value_json TEXT NOT NULL,
                synchronizable INTEGER NOT NULL DEFAULT 1,
                updated_at INTEGER NOT NULL DEFAULT 0,
                origin_device_id TEXT NOT NULL DEFAULT '',
                vector_clock_json TEXT NOT NULL DEFAULT '{}'
            );

            CREATE TABLE IF NOT EXISTS tombstones (
                entity_type TEXT NOT NULL,
                entity_id TEXT NOT NULL,
                deleted_at INTEGER NOT NULL,
                origin_device_id TEXT NOT NULL,
                vector_clock_json TEXT NOT NULL DEFAULT '{}',
                PRIMARY KEY (entity_type, entity_id)
            );

            CREATE TABLE IF NOT EXISTS conflicts (
                id TEXT PRIMARY KEY,
                entity_type TEXT NOT NULL,
                entity_id TEXT NOT NULL,
                local_json TEXT NOT NULL,
                remote_json TEXT NOT NULL,
                created_at INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS sync_meta (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );",
        )?;
        Ok(())
    }

    // -------------------------------------------------------------------------
    // Accounts & Credit Cards
    // -------------------------------------------------------------------------

    /// Lists accounts and cards. Pass `include_deleted = true` when exporting sync snapshots.
    pub fn list_accounts(&self, include_deleted: bool) -> CoreResult<Vec<FinanceAccount>> {
        let sql = if include_deleted {
            "SELECT id, name, kind, opening_balance_cents, credit_limit_cents, closing_day, due_day,
                    archived, card_brand, last_four_digits, card_style, updated_at, deleted_at,
                    origin_device_id, vector_clock_json
             FROM accounts ORDER BY name COLLATE NOCASE ASC"
        } else {
            "SELECT id, name, kind, opening_balance_cents, credit_limit_cents, closing_day, due_day,
                    archived, card_brand, last_four_digits, card_style, updated_at, deleted_at,
                    origin_device_id, vector_clock_json
             FROM accounts WHERE deleted_at IS NULL ORDER BY name COLLATE NOCASE ASC"
        };

        let mut stmt = self.conn.prepare(sql)?;
        let rows = stmt.query_map([], |row| {
            let kind_str: String = row.get(2)?;
            let brand_str: Option<String> = row.get(8)?;
            let vc_str: String = row.get(14)?;
            Ok(FinanceAccount {
                id: row.get(0)?,
                name: row.get(1)?,
                kind: AccountKind::parse_canonical(&kind_str),
                opening_balance_cents: row.get(3)?,
                credit_limit_cents: row.get(4)?,
                closing_day: row.get(5)?,
                due_day: row.get(6)?,
                archived: row.get::<_, i64>(7)? != 0,
                card_brand: brand_str
                    .and_then(|s| serde_json::from_str::<CardBrand>(&format!("\"{}\"", s)).ok()),
                last_four_digits: row.get(9)?,
                card_style: row.get(10)?,
                updated_at: row.get(11)?,
                deleted_at: row.get(12)?,
                origin_device_id: row.get(13)?,
                vector_clock: parse_clock(&vc_str),
            })
        })?;

        let mut out = Vec::new();
        for item in rows {
            out.push(item?);
        }
        Ok(out)
    }

    /// Inserts or updates an account/card row atomically.
    pub fn upsert_account(&self, acc: &FinanceAccount) -> CoreResult<()> {
        let brand = acc
            .card_brand
            .and_then(|b| serde_json::to_string(&b).ok())
            .map(|s| s.trim_matches('"').to_string());
        let vc_json = serde_json::to_string(&acc.vector_clock)?;
        self.conn.execute(
            "INSERT INTO accounts (
                id, name, kind, opening_balance_cents, credit_limit_cents, closing_day, due_day,
                archived, card_brand, last_four_digits, card_style, updated_at, deleted_at,
                origin_device_id, vector_clock_json
            ) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15)
            ON CONFLICT(id) DO UPDATE SET
                name = excluded.name,
                kind = excluded.kind,
                opening_balance_cents = excluded.opening_balance_cents,
                credit_limit_cents = excluded.credit_limit_cents,
                closing_day = excluded.closing_day,
                due_day = excluded.due_day,
                archived = excluded.archived,
                card_brand = excluded.card_brand,
                last_four_digits = excluded.last_four_digits,
                card_style = excluded.card_style,
                updated_at = excluded.updated_at,
                deleted_at = excluded.deleted_at,
                origin_device_id = excluded.origin_device_id,
                vector_clock_json = excluded.vector_clock_json",
            params![
                acc.id,
                acc.name,
                acc.kind.as_str(),
                acc.opening_balance_cents,
                acc.credit_limit_cents,
                acc.closing_day,
                acc.due_day,
                if acc.archived { 1 } else { 0 },
                brand,
                acc.last_four_digits,
                acc.card_style,
                acc.updated_at,
                acc.deleted_at,
                acc.origin_device_id,
                vc_json,
            ],
        )?;
        Ok(())
    }

    /// Permanently removes an account row and records a tombstone for multi-device sync.
    pub fn delete_account(&self, account_id: &str, tombstone: &TombstoneRecord) -> CoreResult<()> {
        self.conn
            .execute("DELETE FROM accounts WHERE id = ?1", params![account_id])?;
        self.upsert_tombstone(tombstone)?;
        Ok(())
    }

    // -------------------------------------------------------------------------
    // Transactions
    // -------------------------------------------------------------------------

    /// Lists stored transactions ordered by purchase date ascending.
    pub fn list_transactions(&self, include_deleted: bool) -> CoreResult<Vec<FinanceTransaction>> {
        let sql = if include_deleted {
            "SELECT id, name, category, amount_cents, date, due_date, tx_type, account_id,
                    target_account_id, status, notes, recurrence, series_id, installment_group_id,
                    installment_number, installment_count, updated_at, deleted_at,
                    origin_device_id, vector_clock_json
             FROM transactions ORDER BY date ASC, id ASC"
        } else {
            "SELECT id, name, category, amount_cents, date, due_date, tx_type, account_id,
                    target_account_id, status, notes, recurrence, series_id, installment_group_id,
                    installment_number, installment_count, updated_at, deleted_at,
                    origin_device_id, vector_clock_json
             FROM transactions WHERE deleted_at IS NULL ORDER BY date ASC, id ASC"
        };

        let mut stmt = self.conn.prepare(sql)?;
        let rows = stmt.query_map([], |row| {
            let type_str: String = row.get(6)?;
            let status_str: String = row.get(9)?;
            let vc_str: String = row.get(19)?;
            Ok(FinanceTransaction {
                id: row.get(0)?,
                name: row.get(1)?,
                category: row.get(2)?,
                amount_cents: row.get(3)?,
                date: row.get(4)?,
                due_date: row.get(5)?,
                tx_type: TransactionType::parse(&type_str),
                account_id: row.get(7)?,
                target_account_id: row.get(8)?,
                status: TransactionStatus::parse(&status_str),
                notes: row.get(10)?,
                recurrence: row.get(11)?,
                series_id: row.get(12)?,
                installment_group_id: row.get(13)?,
                installment_number: row.get(14)?,
                installment_count: row.get(15)?,
                projected: false,
                updated_at: row.get(16)?,
                deleted_at: row.get(17)?,
                origin_device_id: row.get(18)?,
                vector_clock: parse_clock(&vc_str),
            })
        })?;

        let mut out = Vec::new();
        for item in rows {
            out.push(item?);
        }
        Ok(out)
    }

    /// Inserts or updates a batch of transactions inside a single atomic SQLite transaction.
    pub fn upsert_transactions(&mut self, items: &[FinanceTransaction]) -> CoreResult<()> {
        if items.is_empty() {
            return Ok(());
        }
        let tx = self.conn.transaction()?;
        {
            let mut stmt = tx.prepare(
                "INSERT INTO transactions (
                    id, name, category, amount_cents, date, due_date, tx_type, account_id,
                    target_account_id, status, notes, recurrence, series_id, installment_group_id,
                    installment_number, installment_count, updated_at, deleted_at,
                    origin_device_id, vector_clock_json
                ) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18,?19,?20)
                ON CONFLICT(id) DO UPDATE SET
                    name = excluded.name,
                    category = excluded.category,
                    amount_cents = excluded.amount_cents,
                    date = excluded.date,
                    due_date = excluded.due_date,
                    tx_type = excluded.tx_type,
                    account_id = excluded.account_id,
                    target_account_id = excluded.target_account_id,
                    status = excluded.status,
                    notes = excluded.notes,
                    recurrence = excluded.recurrence,
                    series_id = excluded.series_id,
                    installment_group_id = excluded.installment_group_id,
                    installment_number = excluded.installment_number,
                    installment_count = excluded.installment_count,
                    updated_at = excluded.updated_at,
                    deleted_at = excluded.deleted_at,
                    origin_device_id = excluded.origin_device_id,
                    vector_clock_json = excluded.vector_clock_json",
            )?;

            for item in items {
                let vc_json = serde_json::to_string(&item.vector_clock)?;
                stmt.execute(params![
                    item.id,
                    item.name,
                    item.category,
                    item.amount_cents,
                    item.date,
                    item.due_date,
                    item.tx_type.as_str(),
                    item.account_id,
                    item.target_account_id,
                    item.status.as_str(),
                    item.notes,
                    item.recurrence,
                    item.series_id,
                    item.installment_group_id,
                    item.installment_number,
                    item.installment_count,
                    item.updated_at,
                    item.deleted_at,
                    item.origin_device_id,
                    vc_json,
                ])?;
            }
        }
        tx.commit()?;
        Ok(())
    }

    /// Removes transactions by ID and writes matching tombstones atomically.
    pub fn delete_transactions(
        &mut self,
        ids: &[String],
        tombstones: &[TombstoneRecord],
    ) -> CoreResult<()> {
        if ids.is_empty() {
            return Ok(());
        }
        let tx = self.conn.transaction()?;
        {
            let mut del = tx.prepare("DELETE FROM transactions WHERE id = ?1")?;
            for id in ids {
                del.execute(params![id])?;
            }
            let mut tomb = tx.prepare(
                "INSERT INTO tombstones (entity_type, entity_id, deleted_at, origin_device_id, vector_clock_json)
                 VALUES (?1,?2,?3,?4,?5)
                 ON CONFLICT(entity_type, entity_id) DO UPDATE SET
                   deleted_at = excluded.deleted_at,
                   origin_device_id = excluded.origin_device_id,
                   vector_clock_json = excluded.vector_clock_json",
            )?;
            for t in tombstones {
                let vc_json = serde_json::to_string(&t.vector_clock)?;
                tomb.execute(params![
                    t.entity_type,
                    t.entity_id,
                    t.deleted_at,
                    t.origin_device_id,
                    vc_json
                ])?;
            }
        }
        tx.commit()?;
        Ok(())
    }

    // -------------------------------------------------------------------------
    // Budgets
    // -------------------------------------------------------------------------

    pub fn list_budgets(&self, include_deleted: bool) -> CoreResult<Vec<FinanceBudget>> {
        let sql = if include_deleted {
            "SELECT id, category, limit_cents, updated_at, deleted_at, origin_device_id, vector_clock_json
             FROM budgets ORDER BY category COLLATE NOCASE ASC"
        } else {
            "SELECT id, category, limit_cents, updated_at, deleted_at, origin_device_id, vector_clock_json
             FROM budgets WHERE deleted_at IS NULL ORDER BY category COLLATE NOCASE ASC"
        };
        let mut stmt = self.conn.prepare(sql)?;
        let rows = stmt.query_map([], |row| {
            let vc_str: String = row.get(6)?;
            Ok(FinanceBudget {
                id: row.get(0)?,
                category: row.get(1)?,
                limit_cents: row.get(2)?,
                updated_at: row.get(3)?,
                deleted_at: row.get(4)?,
                origin_device_id: row.get(5)?,
                vector_clock: parse_clock(&vc_str),
            })
        })?;
        let mut out = Vec::new();
        for r in rows {
            out.push(r?);
        }
        Ok(out)
    }

    pub fn upsert_budget(&self, b: &FinanceBudget) -> CoreResult<()> {
        let vc_json = serde_json::to_string(&b.vector_clock)?;
        self.conn.execute(
            "INSERT INTO budgets (id, category, limit_cents, updated_at, deleted_at, origin_device_id, vector_clock_json)
             VALUES (?1,?2,?3,?4,?5,?6,?7)
             ON CONFLICT(id) DO UPDATE SET
               category = excluded.category,
               limit_cents = excluded.limit_cents,
               updated_at = excluded.updated_at,
               deleted_at = excluded.deleted_at,
               origin_device_id = excluded.origin_device_id,
               vector_clock_json = excluded.vector_clock_json",
            params![b.id, b.category, b.limit_cents, b.updated_at, b.deleted_at, b.origin_device_id, vc_json],
        )?;
        Ok(())
    }

    pub fn delete_budget(&self, budget_id: &str, tombstone: &TombstoneRecord) -> CoreResult<()> {
        self.conn
            .execute("DELETE FROM budgets WHERE id = ?1", params![budget_id])?;
        self.upsert_tombstone(tombstone)?;
        Ok(())
    }

    // -------------------------------------------------------------------------
    // Recurrences
    // -------------------------------------------------------------------------

    pub fn list_recurrences(&self, include_deleted: bool) -> CoreResult<Vec<FinanceRecurrence>> {
        let sql = if include_deleted {
            "SELECT id, transaction_template_json, frequency, status, starts_on, ends_on,
                    updated_at, deleted_at, origin_device_id, vector_clock_json
             FROM recurrences ORDER BY starts_on ASC"
        } else {
            "SELECT id, transaction_template_json, frequency, status, starts_on, ends_on,
                    updated_at, deleted_at, origin_device_id, vector_clock_json
             FROM recurrences WHERE deleted_at IS NULL ORDER BY starts_on ASC"
        };
        let mut stmt = self.conn.prepare(sql)?;
        let rows = stmt.query_map([], |row| {
            let vc_str: String = row.get(9)?;
            Ok(FinanceRecurrence {
                id: row.get(0)?,
                transaction_template_json: row.get(1)?,
                frequency: row.get(2)?,
                status: row.get(3)?,
                starts_on: row.get(4)?,
                ends_on: row.get(5)?,
                updated_at: row.get(6)?,
                deleted_at: row.get(7)?,
                origin_device_id: row.get(8)?,
                vector_clock: parse_clock(&vc_str),
            })
        })?;
        let mut out = Vec::new();
        for r in rows {
            out.push(r?);
        }
        Ok(out)
    }

    pub fn upsert_recurrence(&self, r: &FinanceRecurrence) -> CoreResult<()> {
        let vc_json = serde_json::to_string(&r.vector_clock)?;
        self.conn.execute(
            "INSERT INTO recurrences (
                id, transaction_template_json, frequency, status, starts_on, ends_on,
                updated_at, deleted_at, origin_device_id, vector_clock_json
            ) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10)
            ON CONFLICT(id) DO UPDATE SET
                transaction_template_json = excluded.transaction_template_json,
                frequency = excluded.frequency,
                status = excluded.status,
                starts_on = excluded.starts_on,
                ends_on = excluded.ends_on,
                updated_at = excluded.updated_at,
                deleted_at = excluded.deleted_at,
                origin_device_id = excluded.origin_device_id,
                vector_clock_json = excluded.vector_clock_json",
            params![
                r.id,
                r.transaction_template_json,
                r.frequency,
                r.status,
                r.starts_on,
                r.ends_on,
                r.updated_at,
                r.deleted_at,
                r.origin_device_id,
                vc_json
            ],
        )?;
        Ok(())
    }

    pub fn delete_recurrence(
        &self,
        recurrence_id: &str,
        tombstone: &TombstoneRecord,
    ) -> CoreResult<()> {
        self.conn.execute(
            "DELETE FROM recurrences WHERE id = ?1",
            params![recurrence_id],
        )?;
        self.upsert_tombstone(tombstone)?;
        Ok(())
    }

    // -------------------------------------------------------------------------
    // Preferences, Tombstones, Conflicts & Sync Meta
    // -------------------------------------------------------------------------

    pub fn get_preference(&self, key: &str) -> CoreResult<Option<PreferenceRecord>> {
        self.conn
            .query_row(
                "SELECT key, value_json, synchronizable, updated_at, origin_device_id, vector_clock_json
                 FROM preferences WHERE key = ?1",
                params![key],
                |row| {
                    let vc_str: String = row.get(5)?;
                    Ok(PreferenceRecord {
                        key: row.get(0)?,
                        value_json: row.get(1)?,
                        synchronizable: row.get::<_, i64>(2)? != 0,
                        updated_at: row.get(3)?,
                        origin_device_id: row.get(4)?,
                        vector_clock: parse_clock(&vc_str),
                    })
                },
            )
            .optional()
            .map_err(Into::into)
    }

    pub fn list_preferences(&self, sync_only: bool) -> CoreResult<Vec<PreferenceRecord>> {
        let sql = if sync_only {
            "SELECT key, value_json, synchronizable, updated_at, origin_device_id, vector_clock_json
             FROM preferences WHERE synchronizable = 1"
        } else {
            "SELECT key, value_json, synchronizable, updated_at, origin_device_id, vector_clock_json
             FROM preferences"
        };
        let mut stmt = self.conn.prepare(sql)?;
        let rows = stmt.query_map([], |row| {
            let vc_str: String = row.get(5)?;
            Ok(PreferenceRecord {
                key: row.get(0)?,
                value_json: row.get(1)?,
                synchronizable: row.get::<_, i64>(2)? != 0,
                updated_at: row.get(3)?,
                origin_device_id: row.get(4)?,
                vector_clock: parse_clock(&vc_str),
            })
        })?;
        let mut out = Vec::new();
        for r in rows {
            out.push(r?);
        }
        Ok(out)
    }

    pub fn upsert_preference(&self, pref: &PreferenceRecord) -> CoreResult<()> {
        let vc_json = serde_json::to_string(&pref.vector_clock)?;
        self.conn.execute(
            "INSERT INTO preferences (key, value_json, synchronizable, updated_at, origin_device_id, vector_clock_json)
             VALUES (?1,?2,?3,?4,?5,?6)
             ON CONFLICT(key) DO UPDATE SET
               value_json = excluded.value_json,
               synchronizable = excluded.synchronizable,
               updated_at = excluded.updated_at,
               origin_device_id = excluded.origin_device_id,
               vector_clock_json = excluded.vector_clock_json",
            params![
                pref.key,
                pref.value_json,
                if pref.synchronizable { 1 } else { 0 },
                pref.updated_at,
                pref.origin_device_id,
                vc_json
            ],
        )?;
        Ok(())
    }

    pub fn list_tombstones(&self) -> CoreResult<Vec<TombstoneRecord>> {
        let mut stmt = self.conn.prepare(
            "SELECT entity_type, entity_id, deleted_at, origin_device_id, vector_clock_json FROM tombstones",
        )?;
        let rows = stmt.query_map([], |row| {
            let vc_str: String = row.get(4)?;
            Ok(TombstoneRecord {
                entity_type: row.get(0)?,
                entity_id: row.get(1)?,
                deleted_at: row.get(2)?,
                origin_device_id: row.get(3)?,
                vector_clock: parse_clock(&vc_str),
            })
        })?;
        let mut out = Vec::new();
        for r in rows {
            out.push(r?);
        }
        Ok(out)
    }

    pub fn upsert_tombstone(&self, t: &TombstoneRecord) -> CoreResult<()> {
        let vc_json = serde_json::to_string(&t.vector_clock)?;
        self.conn.execute(
            "INSERT INTO tombstones (entity_type, entity_id, deleted_at, origin_device_id, vector_clock_json)
             VALUES (?1,?2,?3,?4,?5)
             ON CONFLICT(entity_type, entity_id) DO UPDATE SET
               deleted_at = excluded.deleted_at,
               origin_device_id = excluded.origin_device_id,
               vector_clock_json = excluded.vector_clock_json",
            params![t.entity_type, t.entity_id, t.deleted_at, t.origin_device_id, vc_json],
        )?;
        Ok(())
    }

    pub fn record_conflict(&self, c: &ConflictRecord) -> CoreResult<()> {
        self.conn.execute(
            "INSERT OR REPLACE INTO conflicts (id, entity_type, entity_id, local_json, remote_json, created_at)
             VALUES (?1,?2,?3,?4,?5,?6)",
            params![c.id, c.entity_type, c.entity_id, c.local_json, c.remote_json, c.created_at],
        )?;
        Ok(())
    }

    pub fn list_conflicts(&self) -> CoreResult<Vec<ConflictRecord>> {
        let mut stmt = self.conn.prepare(
            "SELECT id, entity_type, entity_id, local_json, remote_json, created_at
             FROM conflicts ORDER BY created_at DESC",
        )?;
        let rows = stmt
            .query_map([], |row| {
                Ok(ConflictRecord {
                    id: row.get(0)?,
                    entity_type: row.get(1)?,
                    entity_id: row.get(2)?,
                    local_json: row.get(3)?,
                    remote_json: row.get(4)?,
                    created_at: row.get(5)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(rows)
    }

    pub fn delete_conflict(&self, id: &str) -> CoreResult<()> {
        self.conn
            .execute("DELETE FROM conflicts WHERE id = ?1", params![id])?;
        Ok(())
    }

    pub fn get_sync_meta(&self, key: &str) -> CoreResult<Option<String>> {
        self.conn
            .query_row(
                "SELECT value FROM sync_meta WHERE key = ?1",
                params![key],
                |row| row.get(0),
            )
            .optional()
            .map_err(Into::into)
    }

    pub fn set_sync_meta(&self, key: &str, value: &str) -> CoreResult<()> {
        self.conn.execute(
            "INSERT INTO sync_meta (key, value) VALUES (?1, ?2)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            params![key, value],
        )?;
        Ok(())
    }

    /// Removes all financial rows, preferences, tombstones, and conflicts (used during Factory Reset).
    pub fn wipe_all_data(&self) -> CoreResult<()> {
        self.conn.execute_batch(
            "DELETE FROM accounts;
             DELETE FROM transactions;
             DELETE FROM budgets;
             DELETE FROM recurrences;
             DELETE FROM preferences;
             DELETE FROM tombstones;
             DELETE FROM conflicts;",
        )?;
        Ok(())
    }
}

fn parse_clock(json: &str) -> VectorClock {
    serde_json::from_str(json).unwrap_or_default()
}
