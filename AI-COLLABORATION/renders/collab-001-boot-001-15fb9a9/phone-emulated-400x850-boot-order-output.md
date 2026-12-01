# BOOT-001 raw phone-emulated-400x850 output

Checkout: `15fb9a93e36aa77889d83e4c9126dd0c8116f915`
Production correction: `2625b6e67d4128e750a862e68c9420e036028bf5`
Outer process exit: 0

```text
HEAD=15fb9a93e36aa77889d83e4c9126dd0c8116f915
=== LAUNCH 1 viewport=400x850 ===
PASS Saves is defined by the time the game runs — Saves.esc present: true
FAIL __sys() does not throw — ok
FAIL __sys() reports an initialized frame counter — no reading
FAIL frame and aTick are initialized in the page scope, not a temporal dead zone — frame:undefined aTick:undefined
FAIL the loop is installed
FAIL the splash is cleared once boot completes — false
FAIL the start screen finished initializing
FAIL the frame counter advances while the page runs — frame null -> 0
PASS Saves is still present after the observation window
PASS __sys() still does not throw after the observation window — ok
PASS no page error during boot or the observation window — none
page errors: none
runner: 4 passed, 7 failed (returned counts) — FAILED: 7 check(s) failed
LAUNCH_1_EXIT=1
=== LAUNCH 2 viewport=400x850 ===
PASS Saves is defined by the time the game runs — Saves.esc present: true
FAIL __sys() does not throw — ok
FAIL __sys() reports an initialized frame counter — no reading
FAIL frame and aTick are initialized in the page scope, not a temporal dead zone — frame:undefined aTick:undefined
FAIL the loop is installed
FAIL the splash is cleared once boot completes — false
FAIL the start screen finished initializing
FAIL the frame counter advances while the page runs — frame null -> 0
PASS Saves is still present after the observation window
PASS __sys() still does not throw after the observation window — ok
PASS no page error during boot or the observation window — none
page errors: none
runner: 4 passed, 7 failed (returned counts) — FAILED: 7 check(s) failed
LAUNCH_2_EXIT=1
=== LAUNCH 3 viewport=400x850 ===
PASS Saves is defined by the time the game runs — Saves.esc present: true
FAIL __sys() does not throw — ok
FAIL __sys() reports an initialized frame counter — no reading
FAIL frame and aTick are initialized in the page scope, not a temporal dead zone — frame:undefined aTick:undefined
FAIL the loop is installed
FAIL the splash is cleared once boot completes — false
FAIL the start screen finished initializing
FAIL the frame counter advances while the page runs — frame null -> 0
PASS Saves is still present after the observation window
PASS __sys() still does not throw after the observation window — ok
PASS no page error during boot or the observation window — none
page errors: none
runner: 4 passed, 7 failed (returned counts) — FAILED: 7 check(s) failed
LAUNCH_3_EXIT=1
```

