#!/usr/bin/env sh
# COGNITION-001 R1c — the current control execution path.
#
# Runs the core plan through r1c-driver.js inside a disposable copy of the tree, with its own output
# directory, and proves that the committed evidence did not change: the results directory is hashed
# before and after, and the two lists must be identical.
#
# The old run.sh is not used and not modified: it pipes node into tee, which reports tee's status.
# R1a's CRLF-only checks are not part of this gate; see lib/portable-r1c.sh for that path.
#
# Usage (from the worktree root, node on PATH or NODE set):
#   sh research/cognition-001/lib/run-r1c.sh [output-dir]
set -u
ROOT=$(pwd)
NODE_BIN=${NODE:-node}
export COG_SOURCE_ROOT="$ROOT"
BASE=${TMPDIR:-/tmp}/cog-r1c-run
COPY=$BASE/copy
OUT=${1:-$BASE/out}
EVID=$ROOT/research/cognition-001/results

rm -rf "$BASE"
mkdir -p "$COPY" "$OUT"

echo "== evidence hashes before (committed R1, R1a, R1b) =="
find "$EVID" -type f -print0 | sort -z | xargs -0 sha256sum | sed "s|$ROOT/||" > "$OUT/evidence-before.sha256"
wc -l < "$OUT/evidence-before.sha256"

echo "== copy to $COPY (git metadata and archives excluded) =="
tar -c --exclude=.git --exclude='*.zip' -C "$ROOT" . 2>/dev/null | tar -x -C "$COPY"

"$NODE_BIN" "$ROOT/research/cognition-001/lib/r1c-driver.js" --root "$COPY" --out "$OUT" --profile core --label core
STATUS=$?

echo "== evidence hashes after =="
find "$EVID" -type f -print0 | sort -z | xargs -0 sha256sum | sed "s|$ROOT/||" > "$OUT/evidence-after.sha256"
if cmp -s "$OUT/evidence-before.sha256" "$OUT/evidence-after.sha256"; then
  echo "evidence unchanged: $(wc -l < "$OUT/evidence-after.sha256") files identical"
else
  echo "EVIDENCE CHANGED during the run"
  diff "$OUT/evidence-before.sha256" "$OUT/evidence-after.sha256" || true
  [ "$STATUS" -eq 0 ] && STATUS=1
fi

echo "core plan exit status: $STATUS"
exit "$STATUS"
