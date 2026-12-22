//! # saldo-core
//!
//! Pure Rust domain library for **Saldo** (Classic Ledger).
//!
//! ## Architecture Overview
//! This crate intentionally has **zero dependency on Tauri, React, Android, or Desktop UI APIs**.
//! Everything related to financial correctness, persistence, encryption, and multi-device sync
//! lives here so it can be shared identically between Desktop and Mobile targets:
//!
//! - [`domain`]: Core entities (`FinanceAccount`, `FinanceTransaction`, `FinanceBudget`,
//!   `FinanceRecurrence`, settings) and integer-cent money/date utilities.
//! - [`storage`]: Embedded SQLite repository (`SqliteDatabase`) using `rusqlite` with bundled SQLite.
//! - [`finance`]: Financial calculations, infinite monthly recurrence expansion, write use-cases,
//!   local natural-language queries, and PT-BR voice transcript parsing.
//! - [`sync`]: Wire-compatible E2EE cryptography (`Argon2id` + `AES-256-GCM`), vector clocks,
//!   snapshot merging (`schemaVersion: 3`), OAuth 2.0 PKCE helpers, and Google Drive `appDataFolder` sync.

pub mod domain;
pub mod error;
pub mod finance;
pub mod storage;
pub mod sync;

pub use error::{CoreError, CoreResult};
