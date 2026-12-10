#!/usr/bin/env bash
# TIER-CI-001 — the mechanical steps of the page-tier workflow, kept out of the YAML so they can be tested
# (tests/ci/selftest.sh) without running a real tier. Infrastructure only; touches no product or harness file.
#
#   tier.sh setup                         install the locked toolchain into tests/ci/node_modules, verify the node
#                                         binary sha256, install Playwright's Chromium, write $EVID/toolchain.env
#   tier.sh browser-check <path>          the pinned Chromium must exist and be executable
#   tier.sh verify-checkout <dir> <sha>   HEAD must equal <sha> (full 40-hex) and the tree must be clean
#   tier.sh preflight <dir>               tests/reference-runtime.js check() must qualify; exit 2 otherwise
#   tier.sh run <name> <dir> <only>       the tier, once; writes <name>.log/.exit/.load; exit 2 on any infrastructure stop
#   tier.sh verdict <name>...             evidence completeness and per-target results; exit 0/1/2
#
# Exit codes: 0 pass · 1 genuine assertion failure · 2 incomplete or infrastructure stop.
set -euo pipefail

EVID="${EVID:?EVID must name the evidence directory}"
mkdir -p "$EVID"
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
NODE="${TIER_NODE:-node}"
infra() { echo "INFRA-STOP: $*" | tee -a "$EVID/infra.txt" >&2; exit 2; }

stop_group() {
  [ -n "${pid:-}" ] || return 0
  if kill -TERM -- "-$pid" 2>/dev/null; then
    sleep 1
    kill -KILL -- "-$pid" 2>/dev/null || true
  fi
  group_code=0
  wait "$pid" 2>/dev/null || group_code=$?
  pid=
}

case "${1:-}" in
  setup)
    REF_SHA="${NODE_SHA256:?NODE_SHA256 must be the pinned node binary sha256}"
    (cd "$here" && npm ci --no-audit --no-fund) || infra "npm ci failed"
    node_bin="$here/node_modules/node/bin/node"
    real_bin="$(readlink -f "$node_bin" 2>/dev/null || true)"
    [ -x "$real_bin" ] || infra "node binary missing after npm ci"
    got="$(sha256sum "$real_bin" | cut -d' ' -f1)"
    [ "$got" = "$REF_SHA" ] || infra "node binary sha256 $got != pinned $REF_SHA"
    (cd "$here" && PATH="$(dirname "$real_bin"):$PATH" npx --no-install playwright install --with-deps chromium) || infra "playwright chromium install failed"
    chrome="$(cd "$here" && PATH="$(dirname "$real_bin"):$PATH" NODE_PATH="$here/node_modules" "$real_bin" -p "require('playwright').chromium.executablePath()")"
    "$0" browser-check "$chrome"
    {
      echo "TIER_NODE=$real_bin"
      echo "NODE_PATH=$here/node_modules"
      echo "CHROME_PATH=$chrome"
      echo "CHROME_ARGS=--no-sandbox"
    } > "$EVID/toolchain.env"
    {
      echo "node: $("$real_bin" -v) $real_bin sha256 $got"
      echo "acorn: $(NODE_PATH="$here/node_modules" "$real_bin" -p "require('acorn').version")"
      echo "playwright: $(NODE_PATH="$here/node_modules" "$real_bin" -p "require('playwright/package.json').version")"
      echo "chromium: $chrome $("$chrome" --version 2>/dev/null || echo '(version unreadable)')"
    } | tee -a "$EVID/env.txt"
    ;;

  browser-check)
    [ -n "${2:-}" ] && [ -x "$2" ] || infra "pinned Playwright Chromium not found at '${2:-}'"
    ;;

  verify-checkout)
    dir="$2"; sha="$3"
    [[ "$sha" =~ ^[0-9a-f]{40}$ ]] || infra "not a full SHA: '$sha'"
    head="$(git -C "$dir" rev-parse HEAD 2>/dev/null)" || infra "$dir is not a checkout"
    [ "$head" = "$sha" ] || infra "$dir HEAD $head != resolved $sha"
    [ -z "$(git -C "$dir" status --porcelain)" ] || infra "$dir tree is not clean"
    echo "$dir at $head, clean" | tee -a "$EVID/env.txt"
    ;;

  preflight)
    dir="$2"
    (cd "$dir" && "$NODE" -e '
      const R = require("./tests/reference-runtime.js"); const g = R.check();
      console.log(JSON.stringify(R.record(g)));
      process.exit(g.ok ? 0 : R.EXIT.incomplete);
    ') > "$EVID/preflight-$(basename "$dir").json" || infra "runtime does not qualify for $dir: $(cat "$EVID/preflight-$(basename "$dir").json" 2>/dev/null)"
    echo "preflight $dir: qualified" | tee -a "$EVID/env.txt"
    ;;

  run)
    # One tier run. A completed, qualified run (exit 0/1/2 with its summary) returns 0 so the next target may start,
    # whatever the test result. Anything else is an infrastructure stop (exit 2) and the workflow starts no further
    # target: the runner reporting qualified:false (the run is killed as soon as that line appears), an unexpected exit
    # code, a missing summary, a summary that contradicts the exit code, or evidence that cannot be written.
    name="$2"; dir="$3"; only="$4"
    log="$EVID/$name.log"; ex="$EVID/$name.exit"
    : > "$log" 2>/dev/null || infra "$name: cannot write $log"
    : > "$ex.tmp" 2>/dev/null || infra "$name: cannot write $ex"; rm -f "$ex.tmp"
    uptime > "$EVID/$name.load" 2>/dev/null || true
    limit="${TIER_TIMEOUT_SECONDS:-9000}"
    [[ "$limit" =~ ^[1-9][0-9]{0,5}$ ]] || infra "$name: invalid timeout '$limit'"
    pid=
    trap stop_group EXIT
    trap 'infra "$name: interrupted; run stopped"' HUP INT TERM
    # Bash job control puts the background job in its own process group before Node starts.
    set -m
    (cd "$dir" && exec "$NODE" tests/run.js --full --pages --only "$only") >> "$log" 2>&1 &
    pid=$!
    set +m
    deadline=$((SECONDS + limit))
    stop=
    while kill -0 "$pid" 2>/dev/null; do
      envline="$(grep -m1 '^Environment: ' "$log" 2>/dev/null || true)"
      if [ -n "$envline" ] && [[ "$envline" != *'"qualified":true'* ]]; then
        stop="runner reported an unqualified environment; run stopped: $envline"
        break
      fi
      if ((SECONDS >= deadline)); then
        stop="timeout after ${limit}s; run stopped"
        break
      fi
      sleep 1
    done
    if [ -n "$stop" ]; then
      stop_group
      uptime >> "$EVID/$name.load" 2>/dev/null || true
      echo "$group_code" > "$ex" || infra "$name: cannot write $ex"
      infra "$name: $stop"
    fi
    code=0; wait "$pid" || code=$?
    uptime >> "$EVID/$name.load" 2>/dev/null || true
    echo "$code" > "$ex" || infra "$name: cannot write $ex"
    envline="$(grep -m1 '^Environment: ' "$log" || true)"
    summary="$(grep -E '^(ALL GREEN|FAILED|INCOMPLETE|FAILED / INCOMPLETE):' "$log" | tail -1 || true)"
    [[ "$envline" == *'"qualified":true'* ]] || infra "$name: no qualified Environment line (exit $code)"
    case "$code" in 0|1|2) ;; *) infra "$name: runner ended unexpectedly with exit $code" ;; esac
    [ -n "$summary" ] || infra "$name: no runner summary (exit $code)"
    case "$code:$summary" in
      0:ALL\ GREEN:*|1:FAILED:*|1:FAILED\ /\ INCOMPLETE:*|2:INCOMPLETE:*) ;;
      *) infra "$name: summary '$summary' contradicts exit $code" ;;
    esac
    trap - EXIT HUP INT TERM
    echo "$name exit $code — $summary"
    ;;

  verdict)
    shift; bad=0; any_fail=0; any_inc=0
    for name in "$@"; do
      log="$EVID/$name.log"; ex="$EVID/$name.exit"
      if [ ! -s "$log" ]; then echo "$name: EVIDENCE MISSING (no log)"; bad=1; continue; fi
      if [ ! -f "$ex" ] || ! [[ "$(cat "$ex")" =~ ^[0-9]+$ ]]; then echo "$name: EVIDENCE MISSING (no exit code)"; bad=1; continue; fi
      code="$(cat "$ex")"
      envline="$(grep -m1 '^Environment: ' "$log" || true)"
      summary="$(grep -E '^(ALL GREEN|FAILED|INCOMPLETE|FAILED / INCOMPLETE):' "$log" | tail -1 || true)"
      if [ -z "$summary" ]; then echo "$name: EVIDENCE MISSING (no runner summary); exit $code"; bad=1; continue; fi
      if [[ "$envline" != *'"qualified":true'* ]]; then echo "$name: NOT QUALIFIED during run: ${envline:-no environment line}"; bad=1; continue; fi
      case "$code:$summary" in
        0:ALL\ GREEN:*) echo "$name: PASS — $summary" ;;
        1:FAILED\ /\ INCOMPLETE:*) echo "$name: FAIL AND INCOMPLETE — $summary"; any_fail=1; any_inc=1 ;;
        1:FAILED:*)     echo "$name: FAIL — $summary"; any_fail=1 ;;
        2:INCOMPLETE:*) echo "$name: INCOMPLETE — $summary"; any_inc=1 ;;
        *) echo "$name: INCONSISTENT — exit $code with summary '$summary'"; bad=1 ;;
      esac
    done
    [ -f "$EVID/infra.txt" ] && { echo "infrastructure stops:"; cat "$EVID/infra.txt"; bad=1; }
    # Each target's own result is printed above. The job's code: missing or inconsistent evidence is incomplete (2);
    # otherwise a genuine failure (1) outranks an incomplete run (2) only in the sense that both are non-zero and both
    # stay visible above. 2 is used when evidence is missing; 1 when every target has complete evidence and one failed.
    if [ "$bad" = 1 ]; then exit 2; fi
    if [ "$any_fail" = 1 ]; then exit 1; fi
    if [ "$any_inc" = 1 ]; then exit 2; fi
    exit 0
    ;;

  *) echo "usage: tier.sh setup|verify-checkout|preflight|run|verdict" >&2; exit 2 ;;
esac
