#!/usr/bin/env sh
# COGNITION-001 R1c — portable controls: the core plan in an LF copy and in a CRLF copy.
#
# Each representation gets its own copy and its own output directory. No pipe decides a status: the
# exit code of each driver run is captured directly and reported separately. The worked tree is not
# modified.
#
# R1a is historical and CRLF-only (it asserts the raw CRLF fingerprint). It is deliberately not part
# of this gate. To reproduce it in its required representation and keep its own status apart:
#   sh research/cognition-001/lib/portable-r1c.sh --historical
set -u
ROOT=$(pwd)
NODE_BIN=${NODE:-node}
export COG_SOURCE_ROOT="$ROOT"
BASE=${TMPDIR:-/tmp}/cog-r1c-portable
OUT=${1:-$BASE/out}
WANT_HISTORICAL=0
for a in "$@"; do [ "$a" = "--historical" ] && WANT_HISTORICAL=1; done
case "$OUT" in --*) OUT=$BASE/out ;; esac

rm -rf "$BASE"
mkdir -p "$BASE/lf" "$BASE/crlf" "$OUT"

echo "== copy and normalise =="
tar -c --exclude=.git --exclude='*.zip' -C "$ROOT" . 2>/dev/null | tar -x -C "$BASE/lf"
find "$BASE/lf" -name '*.js' -print0 | xargs -0 sed -i 's/\r$//'
cp -r "$BASE/lf/." "$BASE/crlf/"
find "$BASE/crlf" -name '*.js' -print0 | xargs -0 sed -i 's/$/\r/'

echo "== LF copy: core plan =="
"$NODE_BIN" "$ROOT/research/cognition-001/lib/r1c-driver.js" --root "$BASE/lf" --out "$OUT/lf" --profile core --label lf
LF_STATUS=$?
echo "== CRLF copy: core plan =="
"$NODE_BIN" "$ROOT/research/cognition-001/lib/r1c-driver.js" --root "$BASE/crlf" --out "$OUT/crlf" --profile core --label crlf
CRLF_STATUS=$?

HIST_STATUS=not-run
if [ "$WANT_HISTORICAL" -eq 1 ]; then
  echo "== CRLF copy: historical R1a only, in its required representation =="
  "$NODE_BIN" "$ROOT/research/cognition-001/lib/r1c-driver.js" --root "$BASE/crlf" --out "$OUT/crlf-historical" --profile historical --label crlf-historical
  HIST_STATUS=$?
fi

echo "LF core exit=$LF_STATUS"
echo "CRLF core exit=$CRLF_STATUS"
echo "historical R1a exit=$HIST_STATUS (CRLF only; not part of the portable gate)"

[ "$LF_STATUS" -eq 0 ] && [ "$CRLF_STATUS" -eq 0 ]
