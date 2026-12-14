#!/usr/bin/env bash
set -euo pipefail

# Validate that a Page Flow / UX spec markdown file covers core context, visual profile, and all 6 Page States.
# Usage: check-flow-spec.sh <spec_markdown_file>

if [[ $# -lt 1 ]]; then
  echo "Usage: $0 <spec_markdown_file>" >&2
  exit 1
fi

SPEC_FILE="$1"
if [[ ! -f "$SPEC_FILE" ]]; then
  echo "ERROR: Spec file not found: $SPEC_FILE" >&2
  exit 1
fi

MISSING=0
check_section() {
  local label="$1"
  local pattern="$2"
  if grep -qiE "$pattern" "$SPEC_FILE"; then
    echo "  [OK]   $label"
  else
    echo "  [MISS] $label"
    MISSING=$((MISSING + 1))
  fi
}

echo "=== Page Flow & Context Spec Check: $SPEC_FILE ==="
check_section "App Context / User Goal" "(App Context|User Intent|Goal|เป้าหมาย)"
check_section "Auto Visual Profile (A/B)" "(Profile A|Profile B|Visual Profile)"
check_section "Page Flow / Routing / Post-Action" "(Flow Pattern|Page Flow|Entry|Post-Action|URL)"
check_section "State 1: Ideal" "\bIdeal\b"
check_section "State 2: Loading" "\bLoading\b"
check_section "State 3: Empty" "\bEmpty\b"
check_section "State 4: Error" "\bError\b"
check_section "State 5: Partial / Offline" "(Partial|Offline|Degraded)"
check_section "State 6: Restricted" "\bRestricted\b"

echo "=== Summary: $MISSING missing item(s) ==="
if [[ $MISSING -gt 0 ]]; then
  exit 2
fi
exit 0
