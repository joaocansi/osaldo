//! Tauri build script — embeds `tauri.conf.json`, icons, ACL capabilities, and
//! optional Google OAuth client credentials from `.env.local` or process env vars
//! so both Desktop release binaries and Android APKs have compile-time fallbacks.

use std::fs;
use std::path::PathBuf;

fn main() {
    let env_file = PathBuf::from("../.env.local");
    println!("cargo:rerun-if-changed=../.env.local");
    println!("cargo:rerun-if-env-changed=GOOGLE_DESKTOP_CLIENT_ID");
    println!("cargo:rerun-if-env-changed=GOOGLE_DESKTOP_CLIENT_SECRET");
    println!("cargo:rerun-if-env-changed=GOOGLE_ANDROID_CLIENT_ID");

    let file_vars = parse_dotenv(&env_file);
    for (src_key, rustc_key) in [
        ("GOOGLE_DESKTOP_CLIENT_ID", "SALDO_GOOGLE_DESKTOP_CLIENT_ID"),
        (
            "GOOGLE_DESKTOP_CLIENT_SECRET",
            "SALDO_GOOGLE_DESKTOP_CLIENT_SECRET",
        ),
        ("GOOGLE_ANDROID_CLIENT_ID", "SALDO_GOOGLE_ANDROID_CLIENT_ID"),
    ] {
        let value = std::env::var(src_key)
            .ok()
            .filter(|v| !v.trim().is_empty())
            .or_else(|| file_vars.get(src_key).cloned())
            .unwrap_or_default();
        println!("cargo:rustc-env={rustc_key}={value}");
    }

    tauri_build::build()
}

/// Lightweight `.env` parser supporting `KEY=VALUE`, comments, and optional quotes.
fn parse_dotenv(path: &PathBuf) -> std::collections::HashMap<String, String> {
    let mut map = std::collections::HashMap::new();
    let Ok(contents) = fs::read_to_string(path) else {
        return map;
    };
    for raw_line in contents.lines() {
        let line = raw_line.trim();
        if line.is_empty() || line.starts_with('#') {
            continue;
        }
        let Some((k, v)) = line.split_once('=') else {
            continue;
        };
        let key = k.trim().to_string();
        let val = v
            .trim()
            .trim_matches('"')
            .trim_matches('\'')
            .trim()
            .to_string();
        if !key.is_empty() && !val.is_empty() {
            map.insert(key, val);
        }
    }
    map
}
