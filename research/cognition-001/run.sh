#!/usr/bin/env sh
# COGNITION-001 — exact commands. Run from the worktree root.
set -e
mkdir -p research/cognition-001/results
echo "== controls =="
node research/cognition-001/lib/tests.js | tee research/cognition-001/results/tests.log
echo "== three evaluators =="
node research/cognition-001/lib/compare.js | tee research/cognition-001/results/compare.log
echo "== experiment (about 20 s) =="
node research/cognition-001/lib/experiment.js | tee research/cognition-001/results/experiment.log
echo "== production files unchanged since the parent =="
git diff --stat 4dc39a828d4179ed114985a6391d5a3d6cd37180 -- . ':(exclude)research/cognition-001' ':(exclude)AI-COLLABORATION'
echo "== untracked outside the research folder =="
git status --porcelain | grep -v '^?? research/' | grep -v '^?? AI-COLLABORATION/' || true
