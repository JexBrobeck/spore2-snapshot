#!/bin/bash
# P-A5 r2 Part 1: two independent continuations per fixture, separate processes, fresh load each time.
N=/home/claude/tools/n24/node_modules/node/bin/node; export NODE_PATH=/tmp/ac/node_modules:/opt/npm-tools/node_modules
cd "$(dirname "$0")"
for fx in settled realms mature; do for run in 1 2; do
  $N a5prep.js /tmp/wt9662 $fx 300 > $fx-run$run.json 2> $fx-run$run.err; echo "$fx run$run exit $?" >> exits.txt
done; done
echo done >> exits.txt
