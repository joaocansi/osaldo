//! Schema v3 snapshot export and vector-clock / tombstone merge engine.
//!
//! Snapshots are 100% UI-agnostic and platform-agnostic, meaning a Desktop Linux/Windows
//! machine and an Android phone can sync seamlessly without data loss.

use crate::core::domain::{
    now_millis, ConflictRecord, FinanceAccount, FinanceBudget, FinanceRecurrence,
    FinanceTransaction, PreferenceRecord, TombstoneRecord, VectorClock,
};
use crate::core::error::{CoreError, CoreResult};
use crate::core::storage::SqliteDatabase;
use crate::core::sync::vector_clock::{compare_clocks, merge_clocks, tick_clock, ClockRelation};
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};

/// Sync metadata key used to propagate factory resets across linked devices.
pub const SYNC_RESET_MARKER_KEY: &str = "sync.reset_id";

/// Wire-compatible `schemaVersion: 3` snapshot stored inside the encrypted Drive file.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncSnapshotV3 {
    pub schema_version: u8,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub reset_id: Option<String>,
    pub exported_at: String,
    #[serde(default)]
    pub accounts: Vec<FinanceAccount>,
    #[serde(default)]
    pub transactions: Vec<FinanceTransaction>,
    #[serde(default)]
    pub budgets: Vec<FinanceBudget>,
    #[serde(default)]
    pub recurrences: Vec<FinanceRecurrence>,
    #[serde(default)]
    pub preferences: Vec<PreferenceRecord>,
    #[serde(default)]
    pub tombstones: Vec<TombstoneRecord>,
}

/// Summary returned after merging a remote snapshot into the local database.
#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SyncMergeResult {
    pub changed: bool,
    pub conflicts: usize,
}

/// Export/merge orchestrator bound to a local [`SqliteDatabase`].
pub struct SyncSnapshotStore<'a> {
    db: &'a mut SqliteDatabase,
}

impl<'a> SyncSnapshotStore<'a> {
    pub fn new(db: &'a mut SqliteDatabase) -> Self {
        Self { db }
    }

    /// Exports the entire local state into a serializable [`SyncSnapshotV3`].
    pub fn export_snapshot(&self) -> CoreResult<SyncSnapshotV3> {
        Ok(SyncSnapshotV3 {
            schema_version: 3,
            reset_id: self.db.get_sync_meta(SYNC_RESET_MARKER_KEY)?,
            exported_at: chrono::Utc::now().to_rfc3339(),
            accounts: self.db.list_accounts(true)?,
            transactions: self.db.list_transactions(true)?,
            budgets: self.db.list_budgets(true)?,
            recurrences: self.db.list_recurrences(true)?,
            preferences: self.db.list_preferences(true)?,
            tombstones: self.db.list_tombstones()?,
        })
    }

    /// Builds an empty snapshot carrying `reset_id` so other devices clear their data too.
    pub fn empty_reset_snapshot(reset_id: String) -> SyncSnapshotV3 {
        SyncSnapshotV3 {
            schema_version: 3,
            reset_id: Some(reset_id),
            exported_at: chrono::Utc::now().to_rfc3339(),
            accounts: Vec::new(),
            transactions: Vec::new(),
            budgets: Vec::new(),
            recurrences: Vec::new(),
            preferences: Vec::new(),
            tombstones: Vec::new(),
        }
    }

    /// Merges a decrypted remote snapshot into SQLite using vector clocks and tombstones.
    pub fn merge(&mut self, remote: &SyncSnapshotV3) -> CoreResult<SyncMergeResult> {
        if remote.schema_version != 3 {
            return Err(CoreError::Sync("Versão do backup não suportada.".into()));
        }

        let mut changed = false;
        let mut conflicts = 0usize;

        // Propagate factory resets before merging any entities.
        let local_reset = self.db.get_sync_meta(SYNC_RESET_MARKER_KEY)?;
        if remote.reset_id.is_none() && local_reset.is_some() {
            return Ok(SyncMergeResult {
                changed: false,
                conflicts: 0,
            });
        }
        if let Some(ref remote_reset) = remote.reset_id {
            if local_reset.as_deref() != Some(remote_reset.as_str()) {
                self.db.wipe_all_data()?;
                self.db.set_sync_meta(SYNC_RESET_MARKER_KEY, remote_reset)?;
                changed = true;
            }
        }

        // Apply tombstones first so deleted entities cannot be resurrected.
        let mut tombstones = HashSet::new();
        for t in &remote.tombstones {
            self.db.upsert_tombstone(t)?;
            tombstones.insert(format!("{}:{}", t.entity_type, t.entity_id));
        }

        // Merge accounts.
        let local_accounts: HashMap<String, FinanceAccount> = self
            .db
            .list_accounts(true)?
            .into_iter()
            .map(|a| (a.id.clone(), a))
            .collect();
        for acc in &remote.accounts {
            if tombstones.contains(&format!("account:{}", acc.id)) {
                continue;
            }
            match decide_winner(
                local_accounts
                    .get(&acc.id)
                    .map(|l| (&l.vector_clock, l.updated_at)),
                (&acc.vector_clock, acc.updated_at),
            ) {
                MergeWinner::Remote => {
                    self.db.upsert_account(acc)?;
                    changed = true;
                }
                MergeWinner::Conflict => {
                    conflicts += 1;
                    if let Some(local) = local_accounts.get(&acc.id) {
                        self.db.record_conflict(&ConflictRecord {
                            id: format!("conf_{}_{}", now_millis(), acc.id),
                            entity_type: "account".to_string(),
                            entity_id: acc.id.clone(),
                            local_json: serde_json::to_string(local)?,
                            remote_json: serde_json::to_string(acc)?,
                            created_at: now_millis(),
                        })?;
                    }
                }
                MergeWinner::Local => {}
            }
        }

        // Merge transactions in a single SQLite batch.
        let local_txs: HashMap<String, FinanceTransaction> = self
            .db
            .list_transactions(true)?
            .into_iter()
            .map(|t| (t.id.clone(), t))
            .collect();
        let mut to_upsert_txs = Vec::new();
        for tx in &remote.transactions {
            if tombstones.contains(&format!("transaction:{}", tx.id)) {
                continue;
            }
            match decide_winner(
                local_txs
                    .get(&tx.id)
                    .map(|l| (&l.vector_clock, l.updated_at)),
                (&tx.vector_clock, tx.updated_at),
            ) {
                MergeWinner::Remote => {
                    to_upsert_txs.push(tx.clone());
                    changed = true;
                }
                MergeWinner::Conflict => {
                    conflicts += 1;
                    if let Some(local) = local_txs.get(&tx.id) {
                        self.db.record_conflict(&ConflictRecord {
                            id: format!("conf_{}_{}", now_millis(), tx.id),
                            entity_type: "transaction".to_string(),
                            entity_id: tx.id.clone(),
                            local_json: serde_json::to_string(local)?,
                            remote_json: serde_json::to_string(tx)?,
                            created_at: now_millis(),
                        })?;
                    }
                }
                MergeWinner::Local => {}
            }
        }
        self.db.upsert_transactions(&to_upsert_txs)?;

        // Merge budgets.
        let local_budgets: HashMap<String, FinanceBudget> = self
            .db
            .list_budgets(true)?
            .into_iter()
            .map(|b| (b.id.clone(), b))
            .collect();
        for b in &remote.budgets {
            if tombstones.contains(&format!("budget:{}", b.id)) {
                continue;
            }
            if matches!(
                decide_winner(
                    local_budgets
                        .get(&b.id)
                        .map(|l| (&l.vector_clock, l.updated_at)),
                    (&b.vector_clock, b.updated_at),
                ),
                MergeWinner::Remote
            ) {
                self.db.upsert_budget(b)?;
                changed = true;
            }
        }

        // Merge recurrences.
        let local_recs: HashMap<String, FinanceRecurrence> = self
            .db
            .list_recurrences(true)?
            .into_iter()
            .map(|r| (r.id.clone(), r))
            .collect();
        for r in &remote.recurrences {
            if tombstones.contains(&format!("recurrence:{}", r.id)) {
                continue;
            }
            if matches!(
                decide_winner(
                    local_recs
                        .get(&r.id)
                        .map(|l| (&l.vector_clock, l.updated_at)),
                    (&r.vector_clock, r.updated_at),
                ),
                MergeWinner::Remote
            ) {
                self.db.upsert_recurrence(r)?;
                changed = true;
            }
        }

        // Merge synchronizable preferences.
        for pref in &remote.preferences {
            let local = self.db.get_preference(&pref.key)?;
            let should_apply = match local {
                None => true,
                Some(l) => compare_clocks(&pref.vector_clock, &l.vector_clock) == ClockRelation::After,
            };
            if should_apply {
                self.db.upsert_preference(pref)?;
                changed = true;
            }
        }

        Ok(SyncMergeResult { changed, conflicts })
    }

    /// Resolves a recorded concurrent sync conflict by applying either the local or remote
    /// version with a merged & ticked vector clock so the choice propagates to all devices.
    pub fn resolve_conflict(
        &mut self,
        conflict_id: &str,
        use_remote: bool,
        device_id: &str,
    ) -> CoreResult<()> {
        let conflict = self
            .db
            .list_conflicts()?
            .into_iter()
            .find(|c| c.id == conflict_id)
            .ok_or_else(|| CoreError::Sync("Conflito não encontrado.".into()))?;

        match conflict.entity_type.as_str() {
            "account" => {
                let local: FinanceAccount = serde_json::from_str(&conflict.local_json)?;
                let remote: FinanceAccount = serde_json::from_str(&conflict.remote_json)?;
                let mut winner = if use_remote { remote.clone() } else { local.clone() };
                let merged = merge_clocks(&local.vector_clock, &remote.vector_clock);
                winner.vector_clock = tick_clock(&merged, device_id);
                winner.origin_device_id = device_id.to_string();
                winner.updated_at = now_millis();
                self.db.upsert_account(&winner)?;
            }
            "transaction" => {
                let local: FinanceTransaction = serde_json::from_str(&conflict.local_json)?;
                let remote: FinanceTransaction = serde_json::from_str(&conflict.remote_json)?;
                let mut winner = if use_remote { remote.clone() } else { local.clone() };
                let merged = merge_clocks(&local.vector_clock, &remote.vector_clock);
                winner.vector_clock = tick_clock(&merged, device_id);
                winner.origin_device_id = device_id.to_string();
                winner.updated_at = now_millis();
                self.db.upsert_transactions(&[winner])?;
            }
            _ => {}
        }

        self.db.delete_conflict(&conflict.id)?;
        Ok(())
    }
}

enum MergeWinner {
    Local,
    Remote,
    Conflict,
}

fn decide_winner(local: Option<(&VectorClock, i64)>, remote: (&VectorClock, i64)) -> MergeWinner {
    let Some((local_vc, local_ts)) = local else {
        return MergeWinner::Remote;
    };
    match compare_clocks(remote.0, local_vc) {
        ClockRelation::After => MergeWinner::Remote,
        ClockRelation::Before | ClockRelation::Equal => MergeWinner::Local,
        ClockRelation::Concurrent => {
            if remote.1 > local_ts {
                MergeWinner::Remote
            } else {
                MergeWinner::Conflict
            }
        }
    }
}
