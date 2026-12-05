# DIR-D173 — one more WebKit 430 deployed run, and OW-03

**What this is:** DIR-D173 asked for the WebKit 430×932 deployed check to be run once more, to see whether DIR-D161's
`OW-03 … hasStory:false` repeats. It was run once. It did not repeat.

**Tree under test:** `051d63b7c7296cef1b72a564df51c5300d0551ba` — Pages serving the merged 051d63b, as verified file by
file in `DIR-D161-deployed-origin-051d63b.md` (index.html, frame.css, frame.js, frontdoor.js, ui.js, saves.js all
HTTP 200 and identical after normalising CRLF).
**Origin:** `https://jexbrobeck.github.io/spore2-snapshot/`
**Fonts:** `FONTS=real` — the runner reports HTTP 200 and 26 font faces in this run too.
**Runtime:** `bun 1.4.2` + `playwright 1.65.2`. Node 24 is not required here and is not installed on this machine; the
run used Bun in place of Node, and the log says so in its provenance header.
**Engine / viewport:** Playwright WebKit, 430×932, DPR 2, `hasTouch`, mobile UA — the runner's own gate context.

```
ORIGIN=https://jexbrobeck.github.io/spore2-snapshot FONTS=real BROWSER=webkit W=430 H=932 \
  bun AI-COLLABORATION/preflight/phone-fit-001/run-phone-fit.js
```

Log, unedited, with a provenance header: `checks-deployed-051d63b-rerun2-webkit-430x932.log`.

## Result

| run | passed | failed | inconclusive | page errors | disposition |
| --- | --- | --- | --- | --- | --- |
| DIR-D161 (`checks-deployed-051d63b-430x932.log`) | 54 | **1** (OW-03) | 5 | none | INCOMPLETE |
| DIR-D173, this run | **56** | **0** | 4 | none | INCOMPLETE |

The four inconclusive rows are the documented synthetic-gesture set on this engine — `PF-A15e`, `PF-A15g`, `PF-A15i`,
`PF-A10d` — and the runner labels every gesture NON-NATIVE per PF-F05. `PF-A15h` (a touch during the dismissal window
keeps the banner) is the fifth inconclusive from DIR-D161 and passes this time.

## OW-03

```
PASS OW-03 Pause, speed, Deep time and the fold control keep their places whether an event line shows or not —
  noLine:   #play:13,131 .fr-speed:none .fr-xcyc:61,131 .fr-dt:114,131 .fr-tc:183,131
  withLine: #play:13,131 .fr-speed:none .fr-xcyc:61,131 .fr-dt:114,131 .fr-tc:183,131
  hasStory: true
```

The two lists agree, and this time `hasStory` is `true`, so both states the assertion compares actually existed and the
clause was measured rather than skipped. The coordinates match DIR-D161's pair exactly (`13,131 / 61,131 / 114,131 /
183,131`), so nothing moved between the two runs either.

## Reading

`hasStory:false` did not repeat in one rerun on the same origin, same engine, same viewport and same font mode, and it is
absent from every other log in this directory. That is consistent with DIR-D161's conclusion rather than a revision of
it: the failure was the assertion's **precondition** (no event line had been produced yet, so the "with line" state never
existed), not a displaced clock band — which is also what the identical `noLine`/`withLine` lists said at the time.
Treat `hasStory:false` at 430 on WebKit as an intermittent fixture/precondition miss, not a property of 051d63b; the
gate remains Chromium 400×850 (60/0/0 on the same tree) and the native iPhone remains the evidence for touch.

Two runs are not a rate. If it matters, the cheap hardening is in the harness, not the app: make OW-03 establish its
event line before it measures (retry a bounded number of times, or mark the clause INCONCLUSIVE rather than FAIL when
`hasStory` is false). That is a PHONE-FIT harness change and was not made here — DIR-D173 asked for a rerun, and this
round touched no suite code.

## Also in this batch

`candidate/layout-shell-001-r2` (`bf94cf0`) carries the LS-H01–H10 harness round, pushed separately; it contains no
layout code and nothing outside `AI-COLLABORATION/preflight/layout-shell-001/`.

The two documents DIR-D173 names — `AI-COLLABORATION/director/CLAUDE-001/relayed/GPT-6.2-DIR-D171-…-2026-12-04.md`
and `CLAUDE-001/SPEC-PHONE-LAYOUT-003.md` — are not present in this repository (`AI-COLLABORATION/director/` holds only
`inbox/F-A1-freebuff.md`, and neither filename exists in `origin/main`). The round was done from the §2–5 text as
relayed, against the contract the harness itself transcribes in `layout-shell-001/preflight.md`, `sf-mapping.json`
(every PF-A/OW row) and `c-a3-inventory.md`.
