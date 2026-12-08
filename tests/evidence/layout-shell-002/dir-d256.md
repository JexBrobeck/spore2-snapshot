# DIR-D256 — branch tier after the reconcile, and S-01.chrome classified

## Reconcile

`4dc39a8` is an ancestor of the branch: merge commit `f0c92a2` (no conflicts, no rebase, no force-push), with the
S1-09 harness fix and the first r2 homes on top (`d75d6fe`).

## Branch tier: 59 of 59 rows, 773 checks, 0 failed

```
W=430 H=932 bun tests/run.js --full --pages --skip <the 44 model suites>
ALL GREEN: 59 of 59 tests, 773 checks passed, 0 failed, 0 skipped.
```

Raw output: `tier430-page-4dc39a8.log` in this directory. The previous run of the same command was
52 of 55 rows with 5 failed checks.

| row | before | now |
| --- | --- | --- |
| `v_stepclock` | 6 passed / 4 failed | **12 / 0**, 9.4 s |
| `s1_seam` | 24 / 1 (S1-09) | **25 / 0**, 127 s |
| `v_b48` | INCOMPLETE (`child exit 1`) | **10 / 0**, 21.7 s |
| the SSA suites | not present | `v_ssa_guard` 31/31, `v_ssa_st` 14/14, each at both widths |

**`v_b48` report:** it is not a layout-shell row and the branch did not touch it. It was INCOMPLETE because its
`page.click('[data-sys="next"]')` waited on a control the phone shell had moved into a tray; that was fixed on
main before this reconcile, and it now passes in the tier at both required widths.

## S-01.chrome — classified: harness measurement artefact, not a chrome violation

The violation is always the same row: `div.fr-banner.goal`, "Goal reached: A realm", `permitted:false,
banner:false`.

`tests/evidence/layout-shell-002/banner-probe.js` measures the banner system directly (3 of 3 PASS):

```
PASS A goal banner is raised by the product banner queue — {"appeared":true,"goneAt":3699,"maxAtOnce":1,"classNow":[]}
PASS A goal banner removes itself without a tap — {"goneAt":3699}
PASS At most one banner is in the DOM at any moment — {"maxAtOnce":1,"seen":["Goal reached: probe"]}
```

So a goal banner is raised by the same queue as every other banner, one at a time, and it removes itself after
**3.7 s** with no interaction and no residue. It satisfies SPEC-PHONE-LAYOUT-003's banner conditions (one at a
time, outside the dock and the top line, expires by itself, copied to the Journal — `frame.js`'s `nextBanner()`,
`goals.js:70`).

The red is the harness's exemption rule (LS-Q2, `check-layout-shell.js`): the exemption is observed on **the one
banner element sampled before the census**, and "a later banner is a different element and must pass the
qualification on its own". On a mature world the queue is never empty for long — a goal fires, expires, the next
message is already queued — so the census repeatedly finds a *different*, transient banner that the earlier
observation does not cover, and the check reads it as permanent chrome.

Two things I tried and did **not** keep (both reverted, tree clean):

- observing `'no banner up at all'` for up to 6 s: with a live queue that condition is never true;
- watching the counted element until it detaches: the census and the watch disagree — the counted banner is
  usually already gone when the watch starts, and the re-read then picks up the *next* one, which is a different
  element again by the same rule.

What would fix it without weakening the guarantee: sample the census at a moment the check controls — pause the
clock (and therefore goals) for the sample, read chrome with the queue drained — rather than waiting for a gap
that a live queue never leaves. A banner that never expires still fails, because it is present in that sample.

Until then, `S-01.chrome` is red on a mature fixture for the reason above and green on a young world; it is not a
regression from this branch (it fails identically at `ef8ff3e` and at the two runs before it).
