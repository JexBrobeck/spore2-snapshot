#!/bin/sh
# LG-Q1 acceptance check (LG-01…LG-06) for LIVING-GLOBE-001.
# Run at the candidate branch tip:
#   bash AI-COLLABORATION/preflight/living-globe-001/check-lg-q1.sh
# Prints one machine-readable line per check; exits 0 only if all pass.
set -u

cd "$(git rev-parse --show-toplevel 2>/dev/null)" || { echo "not in a git repository"; exit 1; }

BASE="${BASE:-ddc9503}"
STACK="${STACK:-13f407c}"
CAND="${CAND:-$(git rev-list --min-parents=2 --max-count=1 "$BASE"..HEAD)}"
PRE=AI-COLLABORATION/preflight/living-globe-001/
fail=0
PASS() { printf '%s PASS %s\n' "$1" "$2"; }
FAIL() { printf '%s FAIL %s\n' "$1" "$2"; fail=1; }

# One change set, reused by LG-02, LG-04, LG-05.
CHANGED=$(git diff --name-only "$BASE" "$CAND")

# LG-01 — descends from the authorized merge and contains the pinned stack.
p1=$(git rev-parse "$CAND^1" 2>/dev/null)
p2=$(git rev-parse "$CAND^2" 2>/dev/null)
if git merge-base --is-ancestor "$BASE" "$CAND" 2>/dev/null &&
   git merge-base --is-ancestor "$STACK" "$CAND" 2>/dev/null &&
   [ "$p1" = "$(git rev-parse "$BASE")" ] && [ "$p2" = "$(git rev-parse "$STACK")" ]; then
  PASS LG-01 "candidate $(git rev-parse --short "$CAND") is a merge of $(git rev-parse --short "$BASE") (first parent) and $(git rev-parse --short "$STACK") (second parent)"
else
  FAIL LG-01 "ancestry/parentage wrong: parents ${p1:-?}/${p2:-?}"
fi

# LG-02 — protected simulation files identical to the accepted base.
protected_hit=$(printf '%s\n' "$CHANGED" |
  grep -E '^(sim\.js|culture\.js|saves\.js|clock\.js|ledger\.js|speech\.js|persons\.js|reference/|tests/ref_planets\.js|tests/knockouts\.js|tests/fixtures/)' || true)
if [ -z "$protected_hit" ]; then
  PASS LG-02 "protected simulation, ledger, persons, reference and fixture files identical to $BASE"
else
  FAIL LG-02 "protected files changed: $(printf '%s' "$protected_hit" | tr '\n' ' ')"
fi

# LG-03 — no save-schema, RNG or threshold/reference-expectation change in shipped code.
code_hits=$(git diff "$BASE" "$CAND" -- '*.js' ':(exclude)tests' ':(exclude)AI-COLLABORATION' |
  grep -E '^\+' | grep -vE '^\+\+\+' | grep -E 'SAVE_VERSION|Math\.random|schema|RNG' || true)
if [ -z "$code_hits" ]; then
  PASS LG-03 "no added SAVE_VERSION / Math.random / schema / RNG line in shipped code"
else
  FAIL LG-03 "schema or RNG line added: $(printf '%s' "$code_hits" | head -2 | tr '\n' ' ')"
fi

# LG-04 — no unauthorized M6, AOD, fauna R5 or PERF-003 implementation.
unauth=$(printf '%s\n' "$CHANGED" | grep -vE '^(AI-COLLABORATION|docs)/' |
  grep -iE 'm6|aod|fauna|perf[-_]?003|spike' || true)
if [ -z "$unauth" ]; then
  PASS LG-04 "no M6, AOD, fauna-R5 or PERF-003 path outside documentation"
else
  FAIL LG-04 "unauthorized path(s): $(printf '%s' "$unauth" | tr '\n' ' ')"
fi

# LG-05 — every changed file is accounted for in the developer manifest.
subject=$(printf '%s\n' "$CHANGED" | grep -v "^$PRE" || true)
PATHS="$PRE/manifest.paths"
if [ -f "$PATHS" ]; then
  printf '%s\n' "$subject" | grep . | tr -d '\r' | sort > /tmp/lg-changed.$$
  tr -d '\r' < "$PATHS" | sort > /tmp/lg-paths.$$
  missing=$(comm -23 /tmp/lg-changed.$$ /tmp/lg-paths.$$ | tr '\n' ' ')
  extra=$(comm -13 /tmp/lg-changed.$$ /tmp/lg-paths.$$ | tr '\n' ' ')
  rm -f /tmp/lg-changed.$$ /tmp/lg-paths.$$
  if [ -z "$missing" ] && [ -z "$extra" ]; then
    PASS LG-05 "all $(printf '%s\n' "$subject" | grep -c .) changed files are listed in manifest.paths, and it lists nothing else"
  else
    FAIL LG-05 "missing:${missing:- none}; extra:${extra:- none}"
  fi
else
  FAIL LG-05 "manifest.paths missing"
fi

# LG-06 — existing expectations preserved, new suites registered in a tier.
NEW_TESTS="t_presentation t_orbit_cycle t_identity_roundtrip t_lifecycle_populated t_m3_visuals t_m3r2_biology t_m4_immersion t_m5_geography t_m5_exploration t_m5r2 t_m5r3"
unregistered=""
quick=$(grep -m1 'quick: \[' tests/run.js)
fullm=$(grep -m1 'full: \[' tests/run.js)
for t in $NEW_TESTS; do
  printf '%s' "$quick" | grep -q "'$t'" || unregistered="$unregistered quick:$t"
  printf '%s' "$fullm" | grep -q "'$t'" || unregistered="$unregistered full:$t"
done
grep -q "\['v_locked_orbit'\]" tests/run.js || unregistered="$unregistered pages:v_locked_orbit"
for t in t_loadorder ref_planets knockouts t_rendered_frame; do
  printf '%s' "$quick" | grep -q "'$t'" || unregistered="$unregistered dropped-quick:$t"
done
removed=$(git diff "$BASE" "$CAND" -- tests | grep -E '^-' | grep -vE '^---' | grep -E '\b(check|verdict)\(' || true)
if [ -z "$unregistered" ] && [ -z "$removed" ]; then
  PASS LG-06 "11 new model suites and v_locked_orbit registered; existing suites kept; no assertion removed"
else
  FAIL LG-06 "registration gaps:${unregistered:- none}; removed assertions:${removed:- none}"
fi

[ "$fail" -eq 0 ] && echo "ALL PASS" || echo "FAILURES PRESENT"
exit "$fail"
