#!/usr/bin/env sh
# COGNITION-001 R1a — exact commands. Run from the worktree root.
# The R1 logs (tests.log, experiment.log, compare.log) are NOT overwritten: R1a writes its own.
set -e
mkdir -p research/cognition-001/results
echo "== corrective controls (includes the retained R1 suite) =="
node research/cognition-001/lib/tests-r1a.js | tee research/cognition-001/results/tests-r1a.log
echo "== R1b research-contract controls =="
node research/cognition-001/lib/tests-r1b.js | tee research/cognition-001/results/tests-r1b.log
echo "== portability: isolated LF and CRLF copies (no worktree change) =="
sh research/cognition-001/lib/portable.sh | tee research/cognition-001/results/portability-r1b.log
echo "== provenance =="
node research/cognition-001/lib/provenance-log.js | tee research/cognition-001/results/provenance-run.log
echo "== three evaluators =="
node research/cognition-001/lib/compare.js | tee research/cognition-001/results/compare-r1a.log
echo "== experiment (about 20 s), into its own file =="
COG_OUT=experiment-results-r1a.json node research/cognition-001/lib/experiment.js | tee research/cognition-001/results/experiment-r1a.log
echo "== lesion deltas =="
node research/cognition-001/lib/lesion-report.js | tee research/cognition-001/results/lesions-r1a.log
echo "== timing, in parts =="
node research/cognition-001/lib/bench.js | tee research/cognition-001/results/bench-r1a.log
echo "== production files unchanged since the parent =="
git diff --stat 4dc39a828d4179ed114985a6391d5a3d6cd37180 -- . ':(exclude)research/cognition-001' ':(exclude)AI-COLLABORATION'
echo "== untracked outside the research folder =="
git status --porcelain | grep -v '^?? research/' | grep -v '^?? AI-COLLABORATION/' || true
