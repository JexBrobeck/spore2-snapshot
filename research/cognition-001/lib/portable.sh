#!/usr/bin/env sh
# COGNITION-001 R1b — run the suite in isolated LF and CRLF copies of the tree.
# Nothing in the research worktree is modified: the copies live under the system temp folder.
# Usage (from the worktree root, node on PATH): sh research/cognition-001/lib/portable.sh
set -e
ROOT=$(pwd)
TMP="${TMPDIR:-/tmp}/cog-r1b-portable"
rm -rf "$TMP"
mkdir -p "$TMP/lf" "$TMP/crlf"
echo "copying the tree to $TMP (git metadata and archives excluded)"
tar -c --exclude=.git --exclude='*.zip' -C "$ROOT" . 2>/dev/null | tar -x -C "$TMP/lf"
find "$TMP/lf" -name '*.js' -print0 | xargs -0 sed -i 's/\r$//'
cp -r "$TMP/lf/." "$TMP/crlf/"
find "$TMP/crlf" -name '*.js' -print0 | xargs -0 sed -i 's/$/\r/'
for v in lf crlf; do
  echo "== $v copy: the audit reports the line endings it found =="
  (cd "$TMP/$v" && node research/cognition-001/lib/tests-r1b.js) | grep -E "exact inventory|FAIL"
  (cd "$TMP/$v" && node -e "const P=require('./research/cognition-001/lib/provenance'); for (const r of P.audit()) console.log(r.key, r.lineEnding, r.canonicalSha256.slice(0,12), r.canonicalSha256===r.expected?'PIN-OK':'PIN-MISMATCH');")
done
echo "portability run complete; the research worktree was not touched"
