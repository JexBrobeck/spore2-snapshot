#!/bin/bash
# Two independent continuations per fixture, separate processes, fresh load each time. Usage: run.sh <node> <repo at 21abb50> <capYears>
N=${1:-node}; R=${2:?repo}; CAP=${3:-300}; cd "$(dirname "$0")"; : > exits.txt
( cd "$R" && echo "repo $(git rev-parse HEAD) $(git status --porcelain | wc -l) dirty"; echo "node $($N --version) $(command -v $N) $(sha256sum $(command -v $N 2>/dev/null || echo $N) | cut -c1-64)"; uname -a ) > env.txt
for fx in settled realms mature; do for run in 1 2; do
  $N m3inv.js "$R" $fx $CAP > $fx-run$run.json 2> $fx-run$run.err; echo "$fx run$run exit $?" >> exits.txt
done; done
echo done >> exits.txt
