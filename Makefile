# Saldo — Rust Core + Tauri 2 Makefile
# Run all commands from the repository root.

.DEFAULT_GOAL := help

.PHONY: help setup test test-rust check fmt typecheck dev build-web tauri-dev build-desktop android-init build-android clean

help: ## Show available commands
	@echo "Saldo — Rust Core + Tauri 2 (Desktop & Mobile Classic)"
	@echo ""
	@echo "Setup & Quality:"
	@echo "  make setup          Install frontend dependencies"
	@echo "  make test           Run Rust unit + integration tests and TS typecheck"
	@echo "  make fmt            Format Rust sources with cargo fmt"
	@echo "  make check          Run cargo clippy + frontend production build"
	@echo ""
	@echo "Development:"
	@echo "  make dev            Run Vite web preview (use ?platform=desktop or ?platform=mobile)"
	@echo "  make tauri-dev      Run native Tauri 2 Desktop app in dev mode"
	@echo ""
	@echo "Release Builds:"
	@echo "  make build-desktop  Build native Desktop package via Tauri 2"
	@echo "  make android-init   Initialize Tauri 2 Android project"
	@echo "  make build-android  Build Android APK/AAB via Tauri 2"
	@echo "  make clean          Remove dist/ and Rust build artifacts"

setup:
	pnpm install

test-rust:
	cargo test --manifest-path src-tauri/Cargo.toml

typecheck:
	pnpm typecheck

test: test-rust typecheck

fmt:
	cargo fmt --manifest-path src-tauri/Cargo.toml

build-web:
	pnpm build

check:
	cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets
	pnpm build

dev:
	pnpm dev

tauri-dev:
	pnpm tauri:dev

build-desktop:
	pnpm tauri:build

android-init:
	pnpm tauri:android:init

build-android:
	pnpm tauri:android:build

clean:
	rm -rf dist src-tauri/target
