# DIR-D252 — reconcile onto main 4dc39a8, and the r2 homes

## Merge

`candidate/layout-shell-002` merged `4dc39a8` (SSA-Q04, the `--no-ff` merge of `618c998`) with a merge commit;
no conflicts, no rebase, no force-push. Every DIR-D251 fix is present after the merge and re-measured.

## The two branch rows

| row | before | after |
| --- | --- | --- |
| `v_stepclock` | 6 passed / 4 failed (host load) | **12 passed / 0 failed, 9.7 s** — clears with the SSA merge, and now carries 12 checks rather than 10 |
| `s1_seam` | 24 passed / 1 failed (S1-09) | **25 passed / 0 failed, 137 s** — see below |

**S1-09.** The failure was the host, not the lock: `dts [1087,902,924]` means the pair was dispatched a second
after the lock started, so it zoomed every time. The case spent five CDP round trips between starting the lock
and sending the pair (`sys()`, the `#zin` click, `sys()` again, the free-point check, `sys()` again) — on this
machine that is 600–900 ms, and the window it is measuring is 650 ms.

The lock is now started **and proved in one page call**: the first `#zin` click is a real zoom request (honoured,
and it starts the lock), the second lands inside the lock and must be refused (`tz1 === tz0`), and the snapshot
taken between the two is the state the pair will see. The pair is then dispatched immediately. `lockedForMs` is
now the pair's own dispatch time rather than the whole sequence.

## DIR-D251 items after the merge

`ONLY=S-09`: **16 of 16 PASS** — `kill/wipe.activation/name/trap/cancel/purity`, `paths`, `name`, `trap`,
`escape`, `cancel`.

`ONLY=S-05`: **11 of 11 PASS** — `pinch, pinchIn, pinchBoundary, surfaceSetup, drag, doubletap, guard, cancel,
tap, norewrite, longpress`.

## r2 homes — the breadcrumb keyboard (four claims)

`tests/v_visual005_r3.js` now asserts the four claims r2 made about the trail and nothing bound:

| check | how |
| --- | --- |
| A travel crumb is a button with an accessible name | every `[data-cr]` is a `BUTTON` whose `aria-label` starts `Travel to ` |
| A crumb can hold keyboard focus | reached by real `Tab` presses (3 on this build), not by calling `focus()` |
| Enter on a crumb travels to that scale | real `Enter`, then the view the crumb names (`system → system`, `planet → globe`, `realm → surface/town`, `town → town`) |
| Focus stays on the trail after travelling | focus is inside `#crumbs` after the travel |

`v_visual005_r3`: **38 of 38** at 430×932 and at 1400×850.

`r2-mapping.md` updated: those four rows are now **bound**, and the verdict names the nine that still bind to
nothing — the rail's own copy (running label, pause attribution, save hold, deep time), the armed notice's
target, cancel spending nothing, the tool outside `#tools`, the two-tap description, and the panel's own title.
Those are the next homes.
