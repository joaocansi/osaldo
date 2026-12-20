# Requires GNU Make. Run all commands from the repository root.
# Optional overrides:
#   make run-android DEVICE=<id> UI_VARIANT=classic
#   make build-all DART_DEFINES_FILE=dart_defines.local.json

.DEFAULT_GOAL := help

FLUTTER ?= flutter
DART ?= dart
DEVICE ?=
UI_VARIANT ?= both
DART_DEFINES_FILE ?=
DIST_DIR := dist

# Include --dart-define-from-file only when a local file exists.
OPTIONAL_DEFINES := $(if $(and $(DART_DEFINES_FILE),$(wildcard $(DART_DEFINES_FILE))),--dart-define-from-file=$(DART_DEFINES_FILE),)

.PHONY: help doctor devices get clean format format-check analyze test coverage \
	test-one codegen icons run-linux run-android run-windows \
	build-apk-classic build-apk-modern build-apk \
	build-linux-classic build-linux-modern build-linux \
	build-windows-classic build-windows-modern build-windows \
	build-all quality release

help: ## Show available Saldo commands.
	@echo "Saldo - Build & Development Commands"
	@echo ""
	@echo "Setup & quality:"
	@echo "  make get                  Fetch project dependencies"
	@echo "  make clean                Remove build artifacts and refresh dependencies"
	@echo "  make format               Format all Dart sources"
	@echo "  make analyze              Run static analysis (app + packages/core)"
	@echo "  make test                 Run core unit tests and Flutter widget tests"
	@echo "  make codegen              Regenerate Drift/build_runner files"
	@echo ""
	@echo "Development:"
	@echo "  make run-linux            Run Linux desktop (set UI_VARIANT=classic|modern|both)"
	@echo "  make run-android          Run Android app (set DEVICE=<id> UI_VARIANT=classic|modern)"
	@echo ""
	@echo "Separate Classic & Modern Release Builds (written to dist/):"
	@echo "  make build-apk            Build BOTH saldo-classic-android.apk & saldo-modern-android.apk"
	@echo "  make build-apk-classic    Build only dist/saldo-classic-android.apk"
	@echo "  make build-apk-modern     Build only dist/saldo-modern-android.apk"
	@echo "  make build-linux          Build BOTH dist/saldo-classic-linux & dist/saldo-modern-linux"
	@echo "  make build-windows        Build BOTH dist/saldo-classic-windows & dist/saldo-modern-windows"
	@echo "  make build-all            Build Classic & Modern for both Linux and Android"

doctor:
	$(FLUTTER) doctor

devices:
	$(FLUTTER) devices

get:
	$(FLUTTER) pub get

clean:
	$(FLUTTER) clean
	rm -rf $(DIST_DIR) packages/core/.dart_tool android/.gradle
	$(FLUTTER) pub get

format:
	$(DART) format lib test tool packages/core/lib packages/core/test

format-check:
	$(DART) format --output=none --set-exit-if-changed lib test tool packages/core/lib packages/core/test

analyze:
	$(FLUTTER) analyze lib test tool
	cd packages/core && $(DART) analyze

test:
	cd packages/core && $(DART) test
	$(FLUTTER) test $(OPTIONAL_DEFINES)

coverage:
	$(FLUTTER) test --coverage $(OPTIONAL_DEFINES)

test-one:
	$(if $(TEST),,$(error Set TEST, e.g. make test-one TEST=test/app/widget_test.dart))
	$(FLUTTER) test $(TEST) $(OPTIONAL_DEFINES)

codegen:
	cd packages/core && $(DART) run build_runner build --delete-conflicting-outputs

icons:
	$(FLUTTER) pub run flutter_launcher_icons

run-linux:
	$(FLUTTER) run -d linux --dart-define=SALDO_UI=$(UI_VARIANT) $(OPTIONAL_DEFINES)

run-android:
	$(FLUTTER) run $(if $(DEVICE),-d $(DEVICE),) --flavor $(if $(filter modern,$(UI_VARIANT)),modern,classic) --dart-define=SALDO_UI=$(UI_VARIANT) $(OPTIONAL_DEFINES)

run-windows:
	$(FLUTTER) run -d windows --dart-define=SALDO_UI=$(UI_VARIANT) $(OPTIONAL_DEFINES)

# --- Android APKs (separate flavors & package IDs so both can coexist) ---

build-apk-classic:
	mkdir -p $(DIST_DIR)
	$(FLUTTER) build apk --release --flavor classic --dart-define=SALDO_UI=classic $(OPTIONAL_DEFINES)
	cp -f build/app/outputs/flutter-apk/app-classic-release.apk $(DIST_DIR)/saldo-classic-android.apk

build-apk-modern:
	mkdir -p $(DIST_DIR)
	$(FLUTTER) build apk --release --flavor modern --dart-define=SALDO_UI=modern $(OPTIONAL_DEFINES)
	cp -f build/app/outputs/flutter-apk/app-modern-release.apk $(DIST_DIR)/saldo-modern-android.apk

build-apk: build-apk-classic build-apk-modern
	@echo "Generated Android APKs in $(DIST_DIR)/:"
	@ls -lh $(DIST_DIR)/saldo-*-android.apk

# --- Linux Desktop bundles (Classic & Modern) ---

build-linux-classic:
	mkdir -p $(DIST_DIR)
	$(FLUTTER) build linux --release --dart-define=SALDO_UI=classic $(OPTIONAL_DEFINES)
	rm -rf $(DIST_DIR)/saldo-classic-linux
	cp -r build/linux/x64/release/bundle $(DIST_DIR)/saldo-classic-linux

build-linux-modern:
	mkdir -p $(DIST_DIR)
	$(FLUTTER) build linux --release --dart-define=SALDO_UI=modern $(OPTIONAL_DEFINES)
	rm -rf $(DIST_DIR)/saldo-modern-linux
	cp -r build/linux/x64/release/bundle $(DIST_DIR)/saldo-modern-linux

build-linux: build-linux-classic build-linux-modern
	@echo "Generated Linux bundles in $(DIST_DIR)/:"
	@ls -d $(DIST_DIR)/saldo-*-linux

# --- Windows Desktop bundles (Classic & Modern) ---

build-windows-classic:
	mkdir -p $(DIST_DIR)
	$(FLUTTER) build windows --release --dart-define=SALDO_UI=classic $(OPTIONAL_DEFINES)
	rm -rf $(DIST_DIR)/saldo-classic-windows
	cp -r build/windows/x64/runner/Release $(DIST_DIR)/saldo-classic-windows

build-windows-modern:
	mkdir -p $(DIST_DIR)
	$(FLUTTER) build windows --release --dart-define=SALDO_UI=modern $(OPTIONAL_DEFINES)
	rm -rf $(DIST_DIR)/saldo-modern-windows
	cp -r build/windows/x64/runner/Release $(DIST_DIR)/saldo-modern-windows

build-windows: build-windows-classic build-windows-modern

build-all: build-linux build-apk

quality: format-check analyze test

release: quality build-all
