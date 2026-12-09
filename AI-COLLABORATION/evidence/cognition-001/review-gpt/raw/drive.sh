#!/usr/bin/env sh
# AD-D010 — driver: N independent processes, alternating order, every run recorded.
# Usage: sh drive.sh [processes] [evalsPerArchitecture]
set -e
HERE=$(dirname "$0")
NPROC=${1:-12}
NEVAL=${2:-50000}
OUT="$HERE/raw.jsonl"
: > "$OUT"
i=0
while [ "$i" -lt "$NPROC" ]; do
  if [ $((i % 2)) -eq 0 ]; then ORDER=01; else ORDER=10; fi
  node "$HERE/timing.js" "$ORDER" "$NEVAL" >> "$OUT"
  i=$((i + 1))
done
wc -l < "$OUT"
