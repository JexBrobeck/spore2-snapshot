# DIR-D161 — deployed-origin check on 051d63b

**Tree under test:** `051d63b` (`051d63b7c7296cef1b72a564df51c5300d0551ba`).
**Origin:** `https://jexbrobeck.github.io/spore2-snapshot/`
**FONTS:** `real` (`FONTS=real`; Google Fonts not aborted). Both runs report HTTP 200 and **26 font faces**.
**Engine / viewport:** Chromium 400×850 and WebKit 430×932, DPR 2, `hasTouch`, mobile UA for WebKit — the runner's own
gate context.

## Pages is serving 051d63b

Before running, the origin was compared file by file with the checkout:

```
index.html   HTTP 200  identical-modulo-CRLF=true
frame.css    HTTP 200  identical-modulo-CRLF=true
frame.js     HTTP 200  identical-modulo-CRLF=true
frontdoor.js HTTP 200  identical-modulo-CRLF=true
ui.js        HTTP 200  identical-modulo-CRLF=true
saves.js     HTTP 200  identical-modulo-CRLF=true
```

The local clone is CRLF (`core.autocrlf=true`) and the deployed files are LF, so raw byte lengths differ by exactly the
line count; normalised, they are equal. That is the basis for calling this a check **against 051d63b** rather than
against "whatever Pages happens to serve".

## Result

| engine | viewport | passed | failed | inconclusive | exit | page errors |
| --- | --- | --- | --- | --- | --- | --- |
| Chromium | 400×850 | **60** | **0** | **0** | **0** | none |
| WebKit | 430×932 | 54 | **1** | 5 | **1** | none |

Logs, unedited: `checks-deployed-051d63b-400x850.log`, `checks-deployed-051d63b-430x932.log`.

Command, for both:

```
ORIGIN=https://jexbrobeck.github.io/spore2-snapshot FONTS=real BROWSER=<chromium|webkit> W=400 H=850 \
  node AI-COLLABORATION/preflight/phone-fit-001/run-phone-fit.js
```

(`W=430 H=932` for the WebKit run. Node 24 is not installed on this machine; the runs were executed with the Bun that
ships with Freebuff Desktop, `bun` in place of `node`, with `playwright@1.65.2` resolved from a local `node_modules`.)

## The one failure, and what it is not

```
FAIL OW-03 Pause, speed, Deep time and the fold control keep their places whether an event line shows or not —
  noLine:   #play:13,131 .fr-speed:none .fr-xcyc:61,131 .fr-dt:114,131 .fr-tc:183,131
  withLine: #play:13,131 .fr-speed:none .fr-xcyc:61,131 .fr-dt:114,131 .fr-tc:183,131   hasStory:false
```

The two lists are **identical**, so nothing moved: the check failed its precondition, not a measurement. `hasStory:false`
means the page never produced an event line, so the "with line" state it is built to compare against never existed.
Compare `checks-430x932-940e76f.log`, `-c831101.log` and `-fae0239.log`, where OW-03 passes at the same viewport with a
line present. **Recorded as a harness precondition miss at 430 on WebKit, not as a band shift on 051d63b.** No prior log
in this directory contains `hasStory:false`.

The five inconclusives are the expected synthetic-gesture set at 430 on WebKit (PF-A15e, A15g, A15h, A15i, A10d), which
the preflight already documents as INCONCLUSIVE-by-design on this engine; the run quotes PF-F05 and labels every
gesture non-native. Separately, the runner's own font probe prints `Chakra Petch absent` in both engines — the same
line the earlier deployed log (`checks-deployed-dda1d64-400x850.log`) prints with the same 26 faces, so it is a
property of the probe (`document.fonts.check` before the display face is used), not a regression in this run.

## Reading

On the deployed merge, the Chromium gate viewport is clean: 60 of 60, no page errors. At 430 on WebKit the suite is
54/1/5 and exits 1 — one precondition miss and the documented synthetic-gesture set, with no page errors and no band
actually displaced. The earlier deployed reading (`dda1d64`, 4 passed / 6 failed because that build predated the
candidate) no longer describes this origin.
