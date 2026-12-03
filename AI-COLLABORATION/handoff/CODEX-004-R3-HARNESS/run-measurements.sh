#!/usr/bin/env bash
# Chained measurement: waits for the R2 model gate (PID given) to exit, then measures both pins with the same
# configuration. Sequential on purpose: the gate and the browser must never share the CPU.
set -u
BASE="$1"
NODE="$BASE/.tools/node-v24.23.0-win-x64/node.exe"
GATE_PID="${2:-4972}"
mkdir -p "$BASE/measurements"
: > "$BASE/measurements/status.txt"

echo "waiting for gate $GATE_PID at $(date -Is)" >> "$BASE/measurements/status.txt"
for i in $(seq 1 1440); do
  if ! powershell.exe -NoProfile -Command "if (Get-Process -Id $GATE_PID -ErrorAction SilentlyContinue) {exit 0} else {exit 1}"; then
    echo "gate gone at $(date -Is) after ~$((i*5))s" >> "$BASE/measurements/status.txt"
    break
  fi
  sleep 5
done

export NODE_PATH="$BASE/.tools/pw/node_modules"
cd "$BASE"

"$NODE" .tools/pw/measure.mjs --root "$BASE/R2-baseline" --label R2 \
  --scenes forest,grass,fungus,mixed --repeats 3 --out "$BASE/measurements/r2.json" \
  > "$BASE/measurements/r2.log" 2>&1
echo "R2 exit=$? at $(date -Is)" >> "$BASE/measurements/status.txt"

"$NODE" .tools/pw/measure.mjs --root "$BASE/R3-fauna" --label R3 \
  --scenes forest,grass,fungus,mixed --repeats 3 --out "$BASE/measurements/r3.json" \
  > "$BASE/measurements/r3.log" 2>&1
echo "R3 exit=$? at $(date -Is)" >> "$BASE/measurements/status.txt"
echo "done at $(date -Is)" >> "$BASE/measurements/status.txt"
