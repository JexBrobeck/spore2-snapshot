#!/bin/sh
# RECOVERY-STALE-001 ordered-tier campaign (Abacus host).
# Runs the full-tier order up to and including v_save_safety_recovery, so the
# suite under test runs directly after v_saves and v_save_safety, at both widths.
# Read-only. Needs a `playwright` module on NODE_PATH (see ORDERED-TIER-RESULTS.md §4).
set -u
RUNS=${RUNS:-6}
OUT=${OUT:-tests/evidence/recovery-stale-001/campaign/logs}
mkdir -p "$OUT"
for i in $(seq 1 "$RUNS"); do
  echo "=== ordered run $i ==="
  node tests/run.js --full --pages --only v_smoke,v_clock,v_watch,v_watch_purity,v_saves,v_save_safety,v_save_safety_recovery > "$OUT/ordered-run-$i.log" 2>&1
  echo "exit=$?"
  grep -E "^ok page|^FAIL page|^INCOMPLETE page|RECOVERY-STALE-001" "$OUT/ordered-run-$i.log"
  if grep -qE "^FAIL page|^INCOMPLETE page" "$OUT/ordered-run-$i.log"; then
    echo "FIRST FAILURE at run $i"
    break
  fi
done
