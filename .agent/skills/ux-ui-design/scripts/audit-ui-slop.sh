#!/usr/bin/env bash
set -euo pipefail

# Audit UI source files for common AI-slop / prototype markers and accessibility traps (Tech-Agnostic).
# Usage: audit-ui-slop.sh [target_dir]

TARGET_DIR="${1:-.}"

if [[ ! -d "$TARGET_DIR" ]]; then
  echo "ERROR: Directory not found: $TARGET_DIR" >&2
  exit 1
fi

WARNINGS=0
EXCLUDES=(--exclude-dir=.git --exclude-dir=node_modules --exclude-dir=dist --exclude-dir=build --exclude-dir=.venv)

echo "=== UI Anti-AI-Slop & Accessibility Audit ==="
echo "Target: $TARGET_DIR"

scan_ui() {
  local label="$1"
  local pattern="$2"
  local hits
  hits=$(grep -rniE "${EXCLUDES[@]}" "$pattern" "$TARGET_DIR" 2>/dev/null | head -n 10 || true)
  if [[ -n "$hits" ]]; then
    echo "  [WARN] Found $label:"
    echo "$hits" | sed 's/^/    /'
    WARNINGS=$((WARNINGS + 1))
  else
    echo "  [OK]   Clean: $label"
  fi
}

scan_ui "Dummy placeholder text (Lorem ipsum / John Doe / Item 1)" "(lorem ipsum|john doe|jane doe|\bitem 1\b|\bsample 1\b)"
scan_ui "Disabled focus outline without replacement" "outline\s*:\s*(none|0)\b"
scan_ui "Edge-flush left accent stripe (thick border-left or inset left box-shadow risks wedge/curved corner artifact)" "(border-left(-width)?\s*:\s*[3-8]px|border-l-[348]\b|box-shadow\s*:\s*inset\s+[3-8]px\s+0\b)"
scan_ui "Decorative AI/magic icon usage (Sparkles/Wand — ban outside real AI features)" "\b(Sparkles|Wand2|WandSparkles|MagicWand)\b"
scan_ui "Heavy drop shadow classes (prefer crisp 1px hairline border + surface tone)" "\bshadow-(lg|xl|2xl)\b"
scan_ui "Fixed viewport height trap (verify no dead whitespace across breakpoints)" "(min-h-screen|min-height\s*:\s*100vh)"

HAS_ANIM=$(grep -rlE "${EXCLUDES[@]}" "(animation:|transition:|@keyframes)" "$TARGET_DIR" 2>/dev/null | head -n 1 || true)
if [[ -n "$HAS_ANIM" ]]; then
  HAS_REDUCED=$(grep -rlE "${EXCLUDES[@]}" "prefers-reduced-motion" "$TARGET_DIR" 2>/dev/null | head -n 1 || true)
  if [[ -z "$HAS_REDUCED" ]]; then
    echo "  [WARN] Animations/transitions found without any prefers-reduced-motion rule"
    WARNINGS=$((WARNINGS + 1))
  else
    echo "  [OK]   prefers-reduced-motion support detected"
  fi
fi

echo "=== Summary: $WARNINGS UI/a11y warning(s) ==="
exit 0
