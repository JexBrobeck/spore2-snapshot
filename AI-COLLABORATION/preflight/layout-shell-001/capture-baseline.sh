#!/usr/bin/env bash
# LS-R3-04: recapture the legacy baseline with the `before` state and per-action effect markers.
set -u
cd "$(dirname "$0")"
mkdir -p /tmp/ls-capture
for vp in chromium:360x740 chromium:390x844 chromium:400x850 chromium:412x915 chromium:430x932 webkit:430x932; do
  echo "=== capture $vp $(date +%H:%M:%S)"
  CAPTURE=1 MATRIX="$vp" LOGDIR=/tmp/ls-capture bun run-layout-shell.js || echo "CAPTURE FAILED $vp"
done
echo "=== capture done $(date +%H:%M:%S)"
