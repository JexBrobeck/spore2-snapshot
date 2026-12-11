# Courier tests

## salvaged-vectors-http.cjs

Path and ref vectors carried over from STUDIO-COURIER (`r3/paths-r4.test.mjs` and the
git-verifier adversarial suite), ported onto this console's HTTP surface. The originals call
`createGitVerifier()` in-process; the console exposes the same job over `/api/repo/*`, so each
vector becomes a request.

Run it against a live console:

    node courier/server.js &
    node courier/tests/salvaged-vectors-http.cjs

It exits 0 when every vector behaves as the salvaged tests require, 1 otherwise, and prints one
line per vector with what the original asserted and what the console did.

14 vectors. At pin `2f40d6fe` it is 14 of 14 on Windows.

## COURIER-002-SMOKE-TEST.md

The Windows smoke-test report those vectors came from: page load, board and banners against the
queue, banner acknowledgement, valid and refused pastes, Host and Origin checks, and the three
findings (ABACUS-F10, F11, F12) that the vectors caught before the pin fixed them.
