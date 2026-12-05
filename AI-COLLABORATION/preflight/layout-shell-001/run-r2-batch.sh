#!/bin/sh
# DIR-D172 batch: re-capture the matched baseline, then the matrix, then the control sweep.
set -u
cd "$(dirname "$0")/../../.." || exit 1
L=AI-COLLABORATION/preflight/layout-shell-001/logs
R=AI-COLLABORATION/preflight/layout-shell-001/run-layout-shell.js
PHONES="chromium:360x740,chromium:390x844,chromium:400x850,chromium:412x915,chromium:430x932,webkit:430x932,chromium:1400x850"

echo "=== 1. re-capture the matched baseline (LS-H01 metric, per browser) $(date -u +%FT%TZ)"
rm -f AI-COLLABORATION/preflight/layout-shell-001/baseline-main.json
CAPTURE=1 MATRIX="$PHONES" bun "$R"
echo "capture exit=$?"

echo "=== 2. full matrix $(date -u +%FT%TZ)"
MATRIX="$PHONES" LOGDIR="$L" LS_COMMAND="MATRIX=$PHONES LOGDIR=logs bun run-layout-shell.js" bun "$R"
echo "matrix exit=$?"

echo "=== 3. phone control sweep $(date -u +%FT%TZ)"
CONTROLS=1 W=430 H=932 PLANTS=interceptor,nopan,rewriteadvice,cancelacts,bannernel,staleadvice LOGDIR="$L" \
  LS_COMMAND="CONTROLS=1 W=430 H=932 PLANTS=interceptor,nopan,rewriteadvice,cancelacts,bannernel,staleadvice bun run-layout-shell.js" bun "$R"
echo "sweep exit=$?"

echo "=== 4. desktop control sweep $(date -u +%FT%TZ)"
CONTROLS=1 W=1400 H=850 PLANTS=a3false LOGDIR="$L" \
  LS_COMMAND="CONTROLS=1 W=1400 H=850 PLANTS=a3false bun run-layout-shell.js" bun "$R"
echo "desktop sweep exit=$?"
echo "=== done $(date -u +%FT%TZ)"
