#!/usr/bin/env bash
# TIER-CI-001 self-test: the infrastructure controls from AUD-D298 §4 and AUD-D299 §5, run against stub checkouts.
# No real tier, no browser, no network. Each control states what it plants and what tier.sh must do.
set -uo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
pass=0; fail=0
ok()  { echo "PASS  $1"; pass=$((pass+1)); }
bad() { echo "FAIL  $1 — $2"; fail=$((fail+1)); }

# stub checkout: tests/reference-runtime.js (qualified unless STUB_UNQUALIFIED) and tests/run.js (behaviour by STUB_MODE)
mkstub() {
  local d="$1"; mkdir -p "$d/tests"
  cat > "$d/tests/reference-runtime.js" <<'JS'
const EXIT = { pass: 0, fail: 1, incomplete: 2 };
function check() { const bad = !!process.env.STUB_UNQUALIFIED; return { ok: !bad, reasons: bad ? ['node 24.22.0 ≠ 24.23.0'] : [] }; }
function record(g) { return { qualified: g.ok, envMismatch: g.ok ? null : g.reasons.join('; ') }; }
module.exports = { EXIT, check, record };
JS
  cat > "$d/tests/run.js" <<'JS'
const m = process.env.STUB_MODE || 'pass';
const q = (process.env.STUB_RUN_UNQUALIFIED || m === 'unqualified-hang') ? 'false' : 'true';
console.log('Environment: {"node":"24.23.0","qualified":' + q + '}');
if (m === 'hang') { console.log('ok page  v_smoke  1 passed'); setInterval(() => {}, 1000); return; }
if (m === 'pass') { console.log('ALL GREEN: 2 of 2 tests, 5 checks passed, 0 failed, 0 skipped.'); process.exit(0); }
if (m === 'fail') { console.log('FAILED: 1 of 2 tests, 4 checks passed, 1 failed, 0 skipped.'); process.exit(1); }
if (m === 'incomplete') { console.log('INCOMPLETE: 1 of 2 tests, 4 checks passed, 0 failed, 0 skipped.'); process.exit(2); }
if (m === 'nosummary') { process.exit(0); }
if (m === 'mixed') { console.log('FAILED / INCOMPLETE: 1 of 3 tests, 4 checks passed, 1 failed, 0 skipped.'); process.exit(1); }
if (m === 'unqualified-hang') { setInterval(() => {}, 1000); return; }
JS
  (cd "$d" && git init -q && git add -A && git -c user.name=t -c user.email=t@t commit -qm stub)
}
mkstub "$T/main"; mkstub "$T/candidate"
MAIN_SHA="$(git -C "$T/main" rev-parse HEAD)"
fresh() { export EVID="$T/evid-$1"; rm -rf "$EVID"; mkdir -p "$EVID"; }
S="$here/tier.sh"

# 1 qualified preflight → permitted
fresh 1; if "$S" preflight "$T/main" >/dev/null 2>&1; then ok "1 qualified preflight permits execution"; else bad 1 "qualified preflight refused"; fi

# 2 unqualified preflight → exit 2, no tier
fresh 2; STUB_UNQUALIFIED=1 "$S" preflight "$T/main" >/dev/null 2>&1; c=$?
if [ "$c" = 2 ] && [ ! -f "$EVID/main.log" ]; then ok "2 unqualified preflight stops with 2, no tier run"; else bad 2 "exit $c"; fi

# 3 candidate-only mismatch → the workflow preflights both before any run; the candidate preflight fails
fresh 3; "$S" preflight "$T/main" >/dev/null 2>&1; c1=$?; STUB_UNQUALIFIED=1 "$S" preflight "$T/candidate" >/dev/null 2>&1; c2=$?
if [ "$c1" = 0 ] && [ "$c2" = 2 ] && [ ! -f "$EVID/main.log" ] && [ ! -f "$EVID/candidate.log" ]; then ok "3 candidate-only mismatch stops before either tier"; else bad 3 "main $c1 candidate $c2"; fi

# 4 missing browser → infrastructure stop
fresh 4; "$S" browser-check "$T/no-such-chrome" >/dev/null 2>&1; c=$?
if [ "$c" = 2 ] && grep -q "Chromium not found" "$EVID/infra.txt"; then ok "4 missing browser is an infrastructure stop"; else bad 4 "exit $c"; fi

# 5 wrong checkout SHA → infrastructure stop; dirty tree too
fresh 5; "$S" verify-checkout "$T/main" "0000000000000000000000000000000000000000" >/dev/null 2>&1; c=$?
echo x > "$T/main/dirty"; "$S" verify-checkout "$T/main" "$MAIN_SHA" >/dev/null 2>&1; c2=$?; rm -f "$T/main/dirty"
"$S" verify-checkout "$T/main" "$MAIN_SHA" >/dev/null 2>&1; c3=$?
if [ "$c" = 2 ] && [ "$c2" = 2 ] && [ "$c3" = 0 ]; then ok "5 wrong SHA and dirty tree stop; exact clean SHA passes"; else bad 5 "wrong $c dirty $c2 exact $c3"; fi

# 6 runner FAIL → original failure preserved
fresh 6; STUB_MODE=fail "$S" run main "$T/main" v_ >/dev/null; "$S" verdict main > "$EVID/v.txt"; c=$?
if [ "$c" = 1 ] && [ "$(cat "$EVID/main.exit")" = 1 ] && grep -q "main: FAIL" "$EVID/v.txt"; then ok "6 runner FAIL preserved (exit 1, FAIL shown)"; else bad 6 "verdict $c"; fi

# 7 runner INCOMPLETE → original incomplete preserved
fresh 7; STUB_MODE=incomplete "$S" run main "$T/main" v_ >/dev/null; "$S" verdict main > "$EVID/v.txt"; c=$?
if [ "$c" = 2 ] && grep -q "main: INCOMPLETE" "$EVID/v.txt"; then ok "7 runner INCOMPLETE preserved (exit 2, INCOMPLETE shown)"; else bad 7 "verdict $c"; fi

# 8 missing log / missing summary → never a successful verdict
fresh 8; echo 0 > "$EVID/main.exit"; "$S" verdict main > "$EVID/v.txt"; c=$?
STUB_MODE=nosummary "$S" run cand "$T/candidate" v_ >/dev/null 2>&1; r=$?; "$S" verdict cand >> "$EVID/v.txt"; c2=$?; [ "$r" = 2 ] || c2=x
if [ "$c" = 2 ] && [ "$c2" = 2 ] && grep -q "EVIDENCE MISSING (no log)" "$EVID/v.txt" && grep -q "no runner summary" "$EVID/v.txt"; then ok "8 missing log or summary gives no successful verdict"; else bad 8 "verdict $c / $c2"; fi

# 9 timeout → the run is killed, its partial log is kept, the verdict is incomplete
fresh 9; STUB_MODE=hang timeout 2 "$S" run main "$T/main" v_ >/dev/null 2>&1; "$S" verdict main > "$EVID/v.txt"; c=$?
if [ "$c" = 2 ] && [ -s "$EVID/main.log" ] && [ ! -f "$EVID/main.exit" ] && grep -q "no exit code" "$EVID/v.txt"; then ok "9 timeout stops the run, keeps the partial log, verdict incomplete"; else bad 9 "verdict $c"; fi

# 10 valid completed execution → both targets reported, exit 0
fresh 10; "$S" run main "$T/main" v_ >/dev/null; "$S" run candidate "$T/candidate" v_ >/dev/null; "$S" verdict main candidate > "$EVID/v.txt"; c=$?
if [ "$c" = 0 ] && grep -q "main: PASS" "$EVID/v.txt" && grep -q "candidate: PASS" "$EVID/v.txt"; then ok "10 valid execution reports both targets, exit 0"; else bad 10 "verdict $c"; fi

# 11 qualified preflight but the runner itself reports qualified:false → no successful verdict
fresh 11; STUB_RUN_UNQUALIFIED=1 "$S" run main "$T/main" v_ >/dev/null 2>&1; r=$?; "$S" verdict main > "$EVID/v.txt"; c=$?
if [ "$r" = 2 ] && [ "$c" = 2 ] && grep -qE "unqualified environment|no qualified Environment" "$EVID/infra.txt"; then ok "11 runner environment line qualified:false gives no successful verdict"; else bad 11 "verdict $c"; fi

# 12 mixed: one target fails, the other passes → both shown, exit 1
fresh 12; STUB_MODE=fail "$S" run main "$T/main" v_ >/dev/null; "$S" run candidate "$T/candidate" v_ >/dev/null; "$S" verdict main candidate > "$EVID/v.txt"; c=$?
if [ "$c" = 1 ] && grep -q "main: FAIL" "$EVID/v.txt" && grep -q "candidate: PASS" "$EVID/v.txt"; then ok "12 mixed results stay separately visible"; else bad 12 "verdict $c"; fi

# sequence helper: the workflow's steps, main then candidate; a failed step starts no later step
seq2() { "$S" run main "$T/main" v_ >/dev/null 2>&1 && STUB_MODE=pass STUB_RUN_UNQUALIFIED= "$S" run candidate "$T/candidate" v_ >/dev/null 2>&1; }

# 13 runner reports qualified:false while running → killed promptly, candidate never starts
fresh 13; start=$(date +%s); STUB_MODE=unqualified-hang timeout 30 bash -c "$(declare -f seq2); S='$S'; T='$T'; seq2"; took=$(( $(date +%s) - start ))
if [ ! -f "$EVID/candidate.log" ] && [ "$took" -lt 20 ] && grep -q "unqualified environment" "$EVID/infra.txt"; then ok "13 qualified:false mid-run stops the run and the next target (${took}s)"; else bad 13 "took ${took}s, candidate log $( [ -f "$EVID/candidate.log" ] && echo present || echo absent)"; fi

# 14 FAILED / INCOMPLETE summary → both conditions kept, exit 1
fresh 14; STUB_MODE=mixed "$S" run main "$T/main" v_ >/dev/null; r=$?; "$S" verdict main > "$EVID/v.txt"; c=$?
if [ "$r" = 0 ] && [ "$c" = 1 ] && [ "$(cat "$EVID/main.exit")" = 1 ] && grep -q "main: FAIL AND INCOMPLETE" "$EVID/v.txt"; then ok "14 FAILED / INCOMPLETE recognised, exit 1, both conditions shown"; else bad 14 "run $r verdict $c"; fi

# 15 unexpected runner termination → infrastructure stop, candidate never starts
cat > "$T/crash-runner" <<'BASH'
#!/usr/bin/env bash
echo 'Environment: {"qualified":true}'
echo 'ok page  v_smoke  1 passed'
kill -KILL "$BASHPID"
BASH
chmod +x "$T/crash-runner"
fresh 15; TIER_NODE="$T/crash-runner" timeout 30 bash -c "$(declare -f seq2); S='$S'; T='$T'; seq2"
if [ ! -f "$EVID/candidate.log" ] && grep -q "ended unexpectedly" "$EVID/infra.txt"; then ok "15 unexpected termination is an infrastructure stop; next target not started"; else bad 15 "infra: $(cat "$EVID/infra.txt" 2>/dev/null)"; fi

# 16 log destination unwritable → no run, no next target, no successful verdict
fresh 16; mkdir -p "$EVID/main.log"; STUB_MODE=pass timeout 30 bash -c "$(declare -f seq2); S='$S'; T='$T'; seq2"; "$S" verdict main candidate > "$EVID/v.txt" 2>&1; c=$?
if [ "$c" = 2 ] && [ ! -f "$EVID/candidate.log" ] && grep -q "cannot write" "$EVID/infra.txt"; then ok "16 unwritable log stops before the run; no next target; verdict not successful"; else bad 16 "verdict $c"; fi

# 17 ordinary qualified assertion failure → the candidate still runs
fresh 17; STUB_MODE=fail timeout 30 bash -c "$(declare -f seq2); S='$S'; T='$T'; seq2"; "$S" verdict main candidate > "$EVID/v.txt"; c=$?
if [ -f "$EVID/candidate.log" ] && [ "$c" = 1 ] && grep -q "main: FAIL" "$EVID/v.txt" && grep -q "candidate: PASS" "$EVID/v.txt"; then ok "17 a qualified test failure on main still lets the candidate run"; else bad 17 "verdict $c"; fi

# Use shell processes so the control exercises the OS process group even on Git Bash.
cat > "$T/tree-runner" <<'BASH'
#!/usr/bin/env bash
(
  (
    trap '' TERM
    echo "$BASHPID" > "$EVID/grandchild.pid"
    while :; do sleep 1; done
  ) &
  echo "$BASHPID" > "$EVID/child.pid"
  wait
) &
while [ ! -s "$EVID/grandchild.pid" ]; do sleep 0.05; done
printf 'Environment: {"qualified":%s}\n' "$TREE_QUALIFIED"
wait
BASH
chmod +x "$T/tree-runner"

still_running() {
  local p="$1" stat
  kill -0 "$p" 2>/dev/null || return 1
  # An orphan reaped by the host init can briefly remain as a zombie on Linux.
  if [ -r "/proc/$p/stat" ]; then
    stat="$(cat "/proc/$p/stat" 2>/dev/null)" || return 1
    [[ "${stat##*) }" != Z* ]] || return 1
  fi
  return 0
}

tree_control() {
  local n="$1" qualified="$2" reason="$3" c runner_exit child grandchild
  fresh "$n"
  TREE_QUALIFIED="$qualified" TIER_NODE="$T/tree-runner" TIER_TIMEOUT_SECONDS=3 \
    timeout 15 "$S" run main "$T/main" v_ >/dev/null 2>&1
  c=$?
  runner_exit="$(cat "$EVID/main.exit" 2>/dev/null)"
  child="$(cat "$EVID/child.pid" 2>/dev/null)"
  grandchild="$(cat "$EVID/grandchild.pid" 2>/dev/null)"
  if [ "$c" = 2 ] && [[ "$runner_exit" =~ ^[0-9]+$ ]] && [ "$runner_exit" -gt 128 ] \
    && grep -q "$reason" "$EVID/infra.txt" \
    && [[ "$child" =~ ^[1-9][0-9]*$ && "$grandchild" =~ ^[1-9][0-9]*$ ]] \
    && ! still_running "$child" && ! still_running "$grandchild"; then
    ok "$n $reason stops child and TERM-resistant grandchild"
  else
    bad "$n" "exit $c, child ${child:-missing}, grandchild ${grandchild:-missing}"
    for p in "$child" "$grandchild"; do
      if [[ "$p" =~ ^[1-9][0-9]*$ ]] && still_running "$p"; then kill -KILL "$p" 2>/dev/null || true; fi
    done
  fi
}
tree_control 18 false 'unqualified environment'
tree_control 19 true 'timeout after'

echo "selftest: $pass passed, $fail failed"
[ "$fail" = 0 ]
