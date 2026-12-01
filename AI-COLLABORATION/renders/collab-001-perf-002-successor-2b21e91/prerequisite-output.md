# Successor PERF-002 prerequisite output

Execution checkout: `3919125fb2997d1188e3505818800f57f0c50d4d`
Frozen successor: `2b21e91bb0c05656c61cf00b2b518e388a6a0550`
Audit tooling: `bb90dec29e1508250095fda075e37901bad7467f`
Process exit: 0

```text
HEAD=3919125fb2997d1188e3505818800f57f0c50d4d
STATUS=
SYNTAX file=C:\Projects\spore2-perf002-successor\AI-COLLABORATION\reference\audit-tools\lib\audit.js exit=0
SYNTAX file=C:\Projects\spore2-perf002-successor\AI-COLLABORATION\reference\audit-tools\lib\page.js exit=0
SYNTAX file=C:\Projects\spore2-perf002-successor\AI-COLLABORATION\reference\audit-tools\lib\profile.js exit=0
SYNTAX file=C:\Projects\spore2-perf002-successor\AI-COLLABORATION\reference\audit-tools\memory-cycles.js exit=0
SYNTAX file=C:\Projects\spore2-perf002-successor\AI-COLLABORATION\reference\audit-tools\perf-closeup.js exit=0
SYNTAX file=C:\Projects\spore2-perf002-successor\AI-COLLABORATION\reference\audit-tools\preflight.js exit=0
SYNTAX file=C:\Projects\spore2-perf002-successor\AI-COLLABORATION\reference\audit-tools\self-test.js exit=0
SYNTAX file=C:\Projects\spore2-perf002-successor\AI-COLLABORATION\reference\audit-tools\transitions.js exit=0
ADAPTER_SYNTAX_EXIT=0
PASS classify: a valid run inside its criterion passes
PASS classify: a valid run outside it fails
PASS classify: no verdict without validity
PASS classify: a failed precondition outranks everything
PASS classify: a page error outranks acceptance
PASS M1: the criteria are the frozen ones, not v_bench — ["M1-P99-DESKTOP","M1-DESCENT-MAX","M1-GEOMETRY-RETURN","M1-HEAP-GROWTH","M1-NO-MONOTONIC"]
PASS reporting: the 50 ms gate is labelled as reporting
PASS criterion: null measured is not-evaluated
PASS criterion: 33 ms is inside p99 ≤ 33
PASS criterion: 10 MiB is outside "under 10 MB"
PASS criterion: geometry −5 is inside ±5
PASS acceptance: one unevaluated criterion withholds the verdict
PASS acceptance: any failure dominates
PASS acceptance: the milestone is always withheld
PASS summarize: percentiles use the app bench definition — {"frames":5,"median":30,"p95":100,"p99":100,"max":100,"mean":40,"overGate":1,"over2xMedian":1,"gateMs":50}
PASS summarize: empty input is frames 0
PASS splitFrames: cuts by timestamp, not by index — {"pre":[16,20],"during":[40],"post":[16]}
PASS profile: attribution succeeds on a real profile shape
PASS profile: Patch.step is attributed by url and name — ["idle:40","render.submit:2","patch.step:1.5","drawPatch:0.5","patchCard:0.25","reliefKey:0.25","gc:0","program:0"]
PASS profile: drawPatch, patchCard, reliefKey and render submission are attributed — ["idle:40","render.submit:2","patch.step:1.5","drawPatch:0.5","patchCard:0.25","reliefKey:0.25","gc:0","program:0"]
PASS profile: idle is separated from script cost
PASS profile: a profile with no samples is refused, not zeroed
PASS perf-closeup: the module exports a page-test function
PASS perf-closeup: a clean desktop run is a pass — {"passed":1,"failed":0}
PASS perf-closeup: one result file per run — perf-closeup-3919125f-2026-12-01T03-40-59-175Z-9f9491.json,perf-closeup-profile-2d-3919125f-2026-12-01T03-40-59-158Z-7e18fc.cpuprofile.json,perf-closeup-profile-3d-3919125f-2026-12-01T03-40-59-142Z-9b532a.cpuprofile.json
PASS perf-closeup: schema 2 and tool identity
PASS perf-closeup: both modes measured with raw intervals
PASS perf-closeup: a separate CPU profile artifact per mode — perf-closeup-profile-2d-3919125f-2026-12-01T03-40-59-158Z-7e18fc.cpuprofile.json,perf-closeup-profile-3d-3919125f-2026-12-01T03-40-59-142Z-9b532a.cpuprofile.json
PASS perf-closeup: the profile is attributed to app functions
PASS perf-closeup: the criterion is M1's p99 ≤ 33 ms
PASS perf-closeup: v_bench 50 ms appears only as reporting
PASS perf-closeup: equivalence is recorded before and after each mode
PASS perf-closeup: GPU, tier, viewport and DPR recorded
PASS perf-closeup: both SHAs recorded, production matching the frozen implementation — {"impl":"3919125fb2997d1188e3505818800f57f0c50d4d","tool":"bb90dec29e1508250095fda075e37901bad7467f","frozen":true}
PASS perf-closeup: a passing run is exit 0
PASS perf-closeup: slow frames fail the M1 criterion, not the tool — M1-P99-DESKTOP: 57.5 ms (limit ≤ 33)
PASS perf-closeup: an empty frame sample is invalid, never a pass — frames-3d: 3d: 0 frames, at least 120 are required
PASS perf-closeup: a failed sample records the advanced patch and restores the initial state — {"mode":"3d","reason":"frames-3d — 3d: 0 frames, at least 120 are required; span-3d — 3d: sampled 0 ms of a requested 10000 ms","patchAtFailure":{"patchTime":12.5,"population":14,"food":30},"restored":{"ok":true,"state":{"ok":true,"view":"close","playing":true,"speed":1,"hasPatch":true,"patchTime":12.5,"population":14,"alive":14,"food":30,"foodMax":40,"lineages":6,"selected":{"id":3,"sp":2},"triangles":54000,"geometries":120,"textures":8}},"note":"no retry is performed; the state was recorded and restored so a later run cannot be attributed to this one"}
PASS perf-closeup: a null population is invalid, never a pass — population-3d: 3d: __patch reported no population, so the run cannot be attributed
PASS perf-closeup: a phone profile cannot evaluate the desktop criterion — not-evaluated | not-evaluated | exit failed=1 | no desktop criterion was evaluated: the run was phone
PASS perf-closeup: a profile without samples is invalid, not a pass — profile-artifact-3d: 3d: the CPU profile artifact was not written
PASS memory-cycles: the module exports a page-test function
PASS memory-cycles: a flat heap with stable geometry passes — {"passed":1,"failed":0}
PASS memory-cycles: twenty recorded cycles plus two warm-ups
PASS memory-cycles: the baseline is post-warm-up and exited
PASS memory-cycles: natural and retained heap are recorded separately
PASS memory-cycles: renderer geometry and textures at every entry and exit
PASS memory-cycles: the M1 criteria are evaluated — M1-HEAP-GROWTH:pass,M1-GEOMETRY-RETURN:pass,M1-NO-MONOTONIC:pass
PASS memory-cycles: a passing run is a verdict, exit 0
PASS memory-cycles: growth over 10 MB fails M1 — M1-HEAP-GROWTH: 15.259 MiB (limit < 10); M1-NO-MONOTONIC: 1 boolean (limit ≤ 0)
PASS memory-cycles: growth is reported against the baseline — growth=15.259 MiB
PASS memory-cycles: geometry drift beyond ±5 fails — M1-GEOMETRY-RETURN: 80 geometries (limit ± 5); M1-NO-MONOTONIC: 1 boolean (limit ≤ 0)
PASS memory-cycles: an unreadable renderer counter is invalid, never a pass — baseline-renderer: renderer geometry/texture counts are required for the ±5 return criterion
PASS transitions: the module exports a page-test function
PASS transitions: the 3D descent window is derived from the source constant — 1725
PASS transitions: a clean run is a pass — {"passed":1,"failed":0}
PASS transitions: the three periods are separated
PASS transitions: the descent window is source-derived and says so
PASS transitions: the trigger is recorded both rAF-relative and now-relative
PASS transitions: the climb is observed and carries no criterion
PASS transitions: the 2D descent is a control with observed completion
PASS transitions: the only criterion is the descent's 100 ms
PASS transitions: a 130 ms frame inside the descent fails M1 — M1-DESCENT-MAX: 130 ms (limit ≤ 100)
PASS transitions: an unobservable climb is reported, not invented
PASS transitions: a missing climbOut is a harness error — shared-scope: setView and climbOut must be reachable: the page's classic scripts share one scope
PASS transitions: a page error fails the run — {"passed":0,"failed":1}
PASS transitions: the browser verdict is distinguishable from a slow frame — E_PAGE_ERROR — WebGL context lost
PASS preflight: a healthy page passes — {"passed":1,"failed":0}
PASS preflight: it evaluates no criterion and still succeeds
PASS preflight: it reports the population PERF-001 needs — {"agents":14,"rendered":10,"hidden":38,"playing":true,"view":"close","source":"window.__vis3d.surfaceDebug() / surfaceNow()"}
PASS preflight: a missing WebGL names the failing step — webgl: a WebGL context is required for any 3D measurement
AUDIT {"tool":"self-test-write","verdict":"invalid","kind":"validity","reason":"result-file-written: EEXIST: file already exists, mkdir 'C:\\Projects\\spore2-perf002-successor\\AI-COLLABORATION\\reference\\audit-tools\\results\\.write-blocker'","validity":"invalid","acceptance":"pass","implementationHead":"3919125fb2997d1188e3505818800f57f0c50d4d","toolingHead":"bb90dec29e1508250095fda075e37901bad7467f","matchesFrozen":true,"file":"C:\\Projects\\spore2-perf002-successor\\AI-COLLABORATION\\reference\\audit-tools\\results\\.write-blocker\\result.json"}
PASS finish: an unwritable result file produces no pass — {"ok":false,"bytes":null,"error":"EEXIST: file already exists, mkdir 'C:\\Projects\\spore2-perf002-successor\\AI-COLLABORATION\\reference\\audit-tools\\results\\.write-blocker'"}
PASS finish: the write failure is named in the verdict — result-file-written: EEXIST: file already exists, mkdir 'C:\Projects\spore2-perf002-successor\AI-COLLABORATION\reference\audit-tools\results\.write-blocker'
PASS git: revisions resolve through an argument array
PASS git: the pathspec reaches git intact, with no shell quoting — status=0 
PASS git: an intact pathspec produces no usage or pathspec error
PASS git: a nonexistent revision fails as an error, not as a difference
PASS git: a failed command carries a status and a message for the report
PASS diff exit: 0 is identical
PASS diff exit: 1 is a real difference
PASS diff exit: 128 is unknown, never drift
PASS diff exit: a missing status is unknown, never drift
PASS guard: identical production is recorded as a pass
PASS guard: a real difference is recorded as drift — the shipped files differ from the frozen implementation (2b21e91b) — a real difference, not a git failure
PASS guard: a git failure is its own guard, never mistaken for drift — git could not determine whether the shipped files match the frozen implementation (fatal: not a git repository) — identity is unknown, which is not evidence of drift
PASS repoState: the identity comparison is answered, not left as a bare false — {"state":"identical","error":null,"exitStatus":0}
PASS identity: the frozen target is the accepted successor, not the original baseline
PASS identity: the acceptance criteria still name the original baseline as their source — AI-COLLABORATION/VISUAL-002-M1-EVIDENCE.md §5 (frozen at 2caed759)
PASS identity: no acceptance threshold moved with the successor
PASS readResult: a missing result is an explicit failed assertion, not a crash — counted=true logged="FAIL result file no-such-result.json — ENOENT: no such file or directory, open 

90 passed, 0 failed
NOTE: this is a mock-page self-test. It proves the tools load, run, classify and refuse.
It is not a browser measurement and no frame time in it is real. CDP shapes were checked against
node_modules/playwright-core/types/protocol.d.ts; they were not exercised on a live browser.
SELF_TEST_EXIT=0
```

