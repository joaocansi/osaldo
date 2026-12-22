//! Desktop binary entrypoint for Saldo (Linux, Windows, macOS).
//!
//! Notice how thin `main.rs` is: all application setup lives in `lib.rs` so Desktop
//! and Android/iOS share the exact same command registry and initialization logic.

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    saldo_app_lib::run();
}
