//! Strongly-typed error definitions for `saldo-core`.
//!
//! In Rust, we avoid throwing untyped exceptions. Instead, fallible functions return
//! `CoreResult<T>` (a shorthand for `Result<T, CoreError>`), forcing callers to handle
//! every failure mode explicitly.

use thiserror::Error;

/// Unified error type returned by every fallible operation in `saldo-core`.
///
/// The `#[derive(Error)]` macro from `thiserror` automatically implements `std::fmt::Display`
/// and `std::error::Error` using the `#[error("...")]` format strings below.
#[derive(Debug, Error)]
pub enum CoreError {
    /// Input failed a business rule validation (e.g., empty description, amount <= 0).
    #[error("{0}")]
    Validation(String),

    /// A referenced account, card, transaction, or budget does not exist.
    #[error("{0}")]
    NotFound(String),

    /// Paying a credit card invoice would push the source cash account below R$ 0,00.
    /// Callers must prompt the user and retry with `negative_balance_confirmed = true`.
    #[error("NEGATIVE_BALANCE_CONFIRMATION_REQUIRED")]
    NegativeBalanceConfirmationRequired,

    /// Embedded SQLite returned a storage error.
    #[error("Erro no banco de dados local: {0}")]
    Database(#[from] rusqlite::Error),

    /// JSON serialization or deserialization failed.
    #[error("Erro ao processar dados JSON: {0}")]
    Serialization(#[from] serde_json::Error),

    /// Cryptographic key derivation or authenticated decryption failed.
    #[error("{0}")]
    Crypto(String),

    /// Optimistic concurrency conflict while uploading a remote sync snapshot.
    #[error("A versão remota do snapshot foi alterada por outro dispositivo.")]
    RemotePreconditionFailed,

    /// Network, OAuth, or Google Drive API error.
    #[error("{0}")]
    Sync(String),

    /// Outbound HTTP or external AI provider API error.
    #[error("{0}")]
    Network(String),
}

/// Convenience alias used throughout the crate so signatures stay concise.
pub type CoreResult<T> = Result<T, CoreError>;
