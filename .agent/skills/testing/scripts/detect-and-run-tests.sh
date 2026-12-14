#!/usr/bin/env bash
set -euo pipefail

# Dynamically detect the existing test runner in a target project and optionally execute it (Tech-Agnostic).
# Usage: detect-and-run-tests.sh [target_dir] [--run]

TARGET_DIR="."
RUN_MODE=0

for arg in "$@"; do
  case "$arg" in
    --run) RUN_MODE=1 ;;
    -h|--help)
      echo "Usage: $0 [target_dir] [--run]"
      exit 0
      ;;
    *) TARGET_DIR="$arg" ;;
  esac
done

if [[ ! -d "$TARGET_DIR" ]]; then
  echo "ERROR: Target directory not found: $TARGET_DIR" >&2
  exit 1
fi

cd "$TARGET_DIR"

DETECTED_CMD=""
RUNNER_DESC=""

if [[ -f "package.json" ]] && grep -q '"test"' package.json 2>/dev/null; then
  if [[ -f "pnpm-lock.yaml" ]] && command -v pnpm >/dev/null 2>&1; then
    DETECTED_CMD="pnpm test"
  elif [[ -f "yarn.lock" ]] && command -v yarn >/dev/null 2>&1; then
    DETECTED_CMD="yarn test"
  elif [[ -f "bun.lockb" || -f "bun.lock" ]] && command -v bun >/dev/null 2>&1; then
    DETECTED_CMD="bun test"
  elif command -v npm >/dev/null 2>&1; then
    DETECTED_CMD="npm test"
  fi
  RUNNER_DESC="package.json test script"
elif [[ -f "pyproject.toml" || -f "pytest.ini" ]] && command -v pytest >/dev/null 2>&1; then
  DETECTED_CMD="pytest"
  RUNNER_DESC="Python pytest"
elif [[ -f "go.mod" ]] && command -v go >/dev/null 2>&1; then
  DETECTED_CMD="go test ./..."
  RUNNER_DESC="Go test"
elif [[ -f "Cargo.toml" ]] && command -v cargo >/dev/null 2>&1; then
  DETECTED_CMD="cargo test"
  RUNNER_DESC="Rust cargo test"
elif [[ -f "composer.json" && -x "vendor/bin/phpunit" ]]; then
  DETECTED_CMD="./vendor/bin/phpunit"
  RUNNER_DESC="PHPUnit"
elif [[ -f "gradlew" ]]; then
  DETECTED_CMD="./gradlew test"
  RUNNER_DESC="Gradle wrapper"
elif [[ -f "pom.xml" ]] && command -v mvn >/dev/null 2>&1; then
  DETECTED_CMD="mvn test"
  RUNNER_DESC="Maven test"
elif [[ -f "Makefile" ]] && grep -qE '^test:' Makefile 2>/dev/null && command -v make >/dev/null 2>&1; then
  DETECTED_CMD="make test"
  RUNNER_DESC="Makefile test target"
fi

echo "=== Project Test Runner Discovery ==="
echo "Target: $(pwd)"
if [[ -z "$DETECTED_CMD" ]]; then
  echo "  [INFO] No standard automated test runner detected automatically."
  exit 0
fi

echo "  [FOUND] $RUNNER_DESC -> $DETECTED_CMD"
if [[ $RUN_MODE -eq 1 ]]; then
  echo "=== Executing: $DETECTED_CMD ==="
  eval "$DETECTED_CMD"
fi
