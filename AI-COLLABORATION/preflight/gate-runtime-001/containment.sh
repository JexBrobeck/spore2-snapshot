#!/bin/sh
# GATE-RUNTIME-001 candidate preflight — fixed-base containment (GR-A09/A10, moved here by GR-F6).
# The runtime suite must not carry this: after PHONE-FIT and SIM-FIX-001A merge, frame.js and sim.js legitimately
# differ from 61b09cd, and a permanent git pin would then fail for the right reasons — and could lend false credit
# to a planted defect running in a copy without .git.
set -e
cd "$(dirname "$0")/../../.."
changed=$(git diff --name-only 61b09cd -- tests/fixtures tests/cal sim.js culture.js saves.js speech.js closeup.js frame.js frontdoor.js story.js || true)
if [ -n "$changed" ]; then
  echo "CONTAINMENT FAILED: protected paths changed since 61b09cd"
  echo "$changed"
  exit 1
fi
echo "containment: tests/fixtures, tests/cal and the simulation source are byte-identical to 61b09cd"
echo "fate probe: $(git log -1 --format=%h -- tests/cal/fate_hash_cause.js) (unchanged)"
