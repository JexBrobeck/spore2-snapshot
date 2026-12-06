#!/bin/sh
# RECOVERY-STALE-001 campaign runner (Abacus host).
# Runs the page tier repeatedly, capturing the v_save_safety_recovery verdict at
# both widths per run, plus the RECOVERY-STALE-001 detail line on any failure.
# Read-only: runs tests, writes logs under this directory, changes no game file.
set -u
RUNS=${RUNS:-6}
OUT=${OUT:-tests/evidence/recovery-stale-001/campaign}
mkdir -p "$OUT/logs"
for i in $(seq 1 "$RUNS"); do
  echo "=== run $i ==="
  node tests/run.js --full --pages --only v_ > "$OUT/logs/run-$i.log" 2>&1
  echo "exit=$?" >> "$OUT/logs/run-$i.log"
  grep -E "v_save_safety_recovery|RECOVERY-STALE-001" "$OUT/logs/run-$i.log" >> "$OUT/logs/run-$i.recovery.log"
  if grep -q "^FAIL .*v_save_safety_recovery" "$OUT/logs/run-$i.log"; then
    echo "FIRST FAILURE at run $i"
    break
  fi
done
