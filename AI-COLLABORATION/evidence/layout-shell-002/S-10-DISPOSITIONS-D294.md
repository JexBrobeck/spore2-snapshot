# S-10 dispositions at `eb938df` (DIR-D294)

Diagnosis only. No product file and no harness file changed. The candidate stays frozen at
`eb938dfd17b99edc6da414988674847b47b82927`.

## What was run

| item | value |
|---|---|
| application | `eb938df` (full clone, `6e59313` resolves) |
| harness | `check-layout-shell.js` `3c09e9cdb555` (clean run) |
| browser | Chromium `159.0.8154.6`, 430×932, dpr 2, fixture `tests/fixtures/realms.s2w.txt` |
| command | `MATRIX='chromium:430x932' run-layout-shell.js` (full matrix) |
| result | 9 pass / 3 fail / 0 inconclusive / 1 n/a — FAILED on S-05, S-08, S-10 |

This matches the Director's Linux pre-check at `eb938df` (S-05, S-08, S-10).

S-10 row results in the clean run:

```
S-10.mapping      PASS
S-10.suites       INCONCLUSIVE  (the four suites report "skipped")
S-10.containment  FAIL          {"dock":false}
S-10.legacy       FAIL          deep-time beforeSame:false, same:false; raise-tile same:false; water-up same:true
S-10.allowlist    FAIL          undeclared: input.js, loop.js, story.js, view.js
```

The 1,200-character log cut hides the full detail, so one repeat run was made with a logging-only
change (the assert logger also wrote its whole detail to a file; harness hash `17df8bc3f5a7`). It
returned the same 9/3 split. A third run of the same build returned 8 pass / 4 fail, with
`S-13.ground/region` failing. That is a separate timing point, noted here and not investigated.

`S-10.containment` gave **different detail in different runs of the same build**: `{dock:false}` in
two runs, and `{dock:true, reached:5/6}` in one. Both are reported below.

---

## 1. `S-10.allowlist` — FAIL

Row: `check-layout-shell.js:2369`; the block is `:2345-2366`. Base `ALLOW_BASE` default `6e59313`
(`:2347`), head `eb938df`, 380 changed paths, 11 production files, `DECLARED_PROD` (`:60`) holds 7:
`frame.css, frame.js, frontdoor.js, mapui.js, vis3d.js, vis3d-loader.js, vis3d-surface.js`.

**Every product file changed against `6e59313` that is not in `DECLARED_PROD`:**

| file | yes, it is undeclared | what changed | decision that authorised it | same bytes as main `4dc39a8`? |
|---|---|---|---|---|
| `input.js` | yes | `stepOwed`/`owedMsg`/`refuseOwed`; `restart()` refuses while a system step is pending; `#newp` and `#barren` draw no seed when refused | SSA-GUARD, SSA-A02, DIR-D212 (`b56e723`); SSA-F01 (`b3ae89c`) | **yes**, identical |
| `loop.js` | yes | the unfinished half belongs to the world that started it (`owed` scan, `endStep`); `roamerOf` used by both step paths; comment correction | SYSTEM-STEP-ATOMICITY-001, EP-B-F01/F02 (`ce37444`), SSA-A04 (`117a115`) | **yes**, identical |
| `story.js` | yes | `whyById`, `showUnrecorded`, `worldOf`; an event from another world or with no ledger row is "not recorded"; new `Story` exports | DIR-D262 D (`ebcc58f`), DIR-D266 D (`7f63f41`), DIR-D269 (`7aafeb3`) | **no** |
| `view.js` | yes | `tapLog()` on every `lastTap` write and on `endDrag`, gated by `window.__lsTapLog`; `invalidateTapPair(why)` | DIR-D250 §2 (`1f6d895`) | **no** |

So **yes, `view.js` is one of them.** It adds 12 lines, all inside the tap log gate; the product
reads `window.__lsTapLog` nowhere, so the change is inert unless a test turns it on.

Two facts change how this row should be read:

1. **`input.js` and `loop.js` are byte-identical to main `4dc39a8`.** The pin did not change them.
   They are main-line SYSTEM-STEP-ATOMICITY-001 work that the `6e59313` base predates. The row
   reports inherited main work as a candidate breach, because its base is older than the branch.
2. **The successor's own product diff is empty.** `547edbc → eb938df` touches no product file; the
   only product changes the branch carries are `story.js`, `view.js` and the declared
   layout-shell files, which come from DIR-D262/D266/D269/D250 before `547edbc`.

**Is it acceptable under the frozen spec? No, not as recorded.** SPEC-PHONE-LAYOUT-003 line 103
(A-8) says: *"A file allowlist is declared in the preflight; any diff to mixed-ownership files
(`input.js`, `powers.js`, `places.js`, `mapui.js`, `view.js`, `story.js`) gets a line-by-line
justification."* The spec names `input.js`, `view.js` and `story.js` as files that need a written
justification, and none exists in the preflight for any of the four. `loop.js` is not on the spec's
mixed-ownership list at all. Line 12 also says *"Presentation only: no simulation, save-format or
RNG change"*; `loop.js` changes the step path, so A-8 does not cover it however it is declared.

**Also a defect in the row itself:** `prodBase = run('git rev-parse --verify ' + baseSha)`
(`:2353`) resolves the same thing as `base` (`:2350`), so `isProdBase = base === prodBase`
(`:2361`) is always true. The comment promises that prod mode requires the base to be the
production commit; the code cannot fail that test. The row's "production allowlist" is therefore
the same measurement as the tests one.

Disposition: the failure is real (four undeclared product files) but says nothing about the
successor pin. Two fixes are needed, and they are separate: point `ALLOW_BASE` at `547edbc` (the
frozen product baseline), and write the line-by-line justification for `input.js`, `story.js`,
`view.js` that A-8 line 103 asks for, or declare them.

---

## 2. `S-10.legacy` — FAIL

Row: `check-layout-shell.js:2185`; the probe is `legacyProbe` (`:272-320`), the same function used
by the baseline capture (`:428`) and by this row (`:2319`). Both sides therefore use one code path.

**Probe sequence (identical on both builds):** for each of three actions, `restore(fixture)` (fetch,
`Saves.open`, `restoreGame`, pause, deep time off, 350 ms) → read `authority` → read the action's
own marker → run the action → 200 ms → read marker → read `authority`.

| step | main side (probe step) |
|---|---|
| deep-time | click `#frdt`, 600 ms; marker = `#geoRow [data-g="10"]` pressed state |
| raise-tile | click `[data-tool="raise"]`, 350 ms; `pointerdown`+`pointerup` on `#map` at 45 % / 55 % of its box; 800 ms; marker = sum of `__planet.elev` |
| water-up | click `#waterup`, 700 ms; marker = `seaLevelM` + `ocean` |

The main side below is the recorded run in `baseline-main.json`, viewport `chromium:430x932`,
sha `b5d96f3`, captured 2026-12-05.

| action | before (hash / rs) | after (hash) | elevation or water marker |
|---|---|---|---|
| deep-time | main `4a4947045be1d5b3` / `[1466922199,1641493252,-704410800,1488870207]` — cand `fff6892826ed9297` / `[-1218321120,150202328,1131853582,1488876507]` | main `cd0d470497aa44e2` — cand `7b1289285ea7992b` | `false → true` on both |
| raise-tile | **identical**: `4a4947045be1d5b3`, same rs, year 1542, bank 300 | main `927d12e2e7e739f3` — cand `f882e4c35e9ad217` | start `-20040702.98` both; after main `-20047769.48` (Δ `-7066.50`), cand `-20046893.68` (Δ `-6190.70`) |
| water-up | identical `4a4947045be1d5b3`, same rs | **identical** `3ec05d64566af298` | `-6,0.6982 → -6,0.7182` both |

**First point of divergence: the first `restore`, before any action runs.** Only the hash and the
RNG stream differ there; bank, year (1,542) and view (surface) match. By the second `restore` the
candidate matches main exactly, so the restore path itself is faithful: this is the page state the
probe inherits, not a restore defect.

**Does the probe take a different UI path, or does the same action give a different outcome?** Both
sides dispatch the same events at the same place with the same tool, and `ran`, `effect` and
`changed` are true for all three actions on both. For `water-up` the same action gives byte-equal
authority. For `raise-tile` the same start (identical hash) gives a different end: the elevation sum
moved by 875.80 less, and the save hash differs. That is an authoritative difference, not a
presentation one. The cause of the different amount is not localised: it is not the probe path and
not the map box (S-01.grid and S-02.matched pass against this same baseline), so it lies inside the
action's effect.

**Is it acceptable? No.** SPEC-PHONE-LAYOUT-003 line 103 (A-8) requires that *"deliberate legacy
actions produce the same state as on main"*, and `raise-tile` does not. But the row also has a
harness weakness: the baseline was captured with the probe at `:428` (an early, clean page state)
and it is asserted at `:2319` (late, after the S-10 containment probe has pressed buttons in every
tray). The first row can never be stable that way. The comparison should be made from a fresh page,
or capture-time and assert-time rows should be compared to each other, not across page states.

---

## 3. `S-10.containment` — FAIL

Probe `check-layout-shell.js:2246-2309`, assert `:2313`.

Two different results were measured from the same build.

**(a) `{"dock":false}` (two runs).** `window.__ls` caches DOM nodes at install time; the probe reads
`const L = window.__ls; if (!L.dock) return { dock:false }`. `__ls` is built by `inject()`
(`:117`, `:263`) from the `dock` found then (`:266`). The S-12 block reloads the page and injects at
once (`:2085`), before the welcome is dismissed (`:2086`). When the shell has not built `.ls-dock`
at that moment, `__ls.dock` is `null` for the rest of the run and S-10 measures nothing. Earlier
rows (S-03, S-04) passed because they ran before that reload. This is a harness race, and it makes
the row non-deterministic.

**(b) `{"dock":true, reached:5/6}` (one run).** Measured record:

| tray | route | reached | browsed | same |
|---|---|---|---|---|
| time | dock | yes | 3 | **true** |
| journal | dock | yes | 3 | false |
| atlas | dock | yes | 3 | false |
| world | dock | yes | 3 | false |
| place | subject | **no** | 0 | false |
| experiment | dock | yes | 3 | false |

Journal diff: `before` hash `b46429d034478b1a`, `rs [1466922199,1641493252,-704410800,1488870207]`
→ `afterOpen` hash `542516712b764bef`, `rs [-1218321120,150202328,1131853582,1488876507]`, year
1,542 unchanged, bank 300 unchanged, view unchanged.

**What escapes, and why.** Two things fail, and they are different in kind:

1. **The Place tray has no subject to open.** The probe reaches Place by dispatching a tap on the
   map (`:2270-2279`); that tap selected nothing, so `reached` is 5 of 6. The tray was not
   measured, not "contained".
2. **Authority changes while browsing.** It changes on the first tray after the Time tray, and
   stays changed for every tray after it. The save hash and the RNG stream move while the year
   stays at 1,542. A hash change with no action is exactly what A-8 line 103 forbids. Because the
   year does not move, a full world step did not run; the shape fits a half step (the split path
   added by `loop.js`/`ce37444`) or a `settings` write, since `Saves.snapshot()` includes
   `settings.speed` and `settings.goals` (`saves.js:394`) and the probe presses up to three passive
   buttons per tray, which in the Time tray are speed buttons. The Journal's own paint
   (`frame.js:532`) and ingest (`frame.js:558`) do not write the save (`frame.js:527` keeps the log
   in-page), so the Journal is the first place the change is *seen*, not necessarily where it is
   *made*. **The exact writer is not localised in this diagnosis.**

The RNG vector the Journal's open leaves behind, `[-1218321120,150202328,1131853582,1488876507]`,
is the same vector the first `S-10.legacy` row starts from. So the two failures are one event: the
state the containment probe leaves is what the legacy probe then inherits.

**Is it acceptable? No.** A-8 line 103 requires opening, closing and browsing every tray to leave
authoritative state, energy and RNG identical. On this run it does not, and one tray could not be
opened at all. But the row cannot be used as evidence until the dock race is removed and the Place
route is settled, because two of three runs measured nothing.

---

## 4. `S-10.suites` — INCONCLUSIVE, by design

`run-layout-shell.js:19-20` sets `SUITES='0'` unless `RUN_SUITES=1` ("the default matrix stays
fast"). `check-layout-shell.js:2395` asserts `null` when `SUITES === '0'`, so the row reports
INCONCLUSIVE with `{v_continue:"skipped", …}` and can never PASS or FAIL in the matrix.

**Confirmed by reading the code.** The four suites (`v_continue`, `v_save_safety`,
`v_save_safety_recovery`, `v_watch_purity`) are the page-tier tests run through `tests/serve.js`
(`:2239-2244`), and `RUN_SUITES=1` runs them inside the matrix. I did not run `RUN_SUITES=1`, so I
cannot say they are green at `eb938df`.

---

## Summary for acceptance

| row | fails at `eb938df`? | caused by the successor pin? | acceptable under SPEC-PHONE-LAYOUT-003? |
|---|---|---|---|
| `S-10.allowlist` | yes | no — stale base (`6e59313`) reports main-line work; the pin's own product diff is empty | no: A-8 line 103 wants line-by-line justification for `input.js`, `story.js`, `view.js`; `loop.js` is outside A-8 |
| `S-10.legacy` | yes | partly — `raise-tile` reaches a different state from an identical start | no: A-8 line 103 requires the same state as main |
| `S-10.containment` | yes | not shown — the row measured `dock:false` twice and an unsettled probe once | no: authority moves during the browse, and Place is not reached |
| `S-10.suites` | no (INCONCLUSIVE) | no | yes, by design; not measured here |

Nothing in this note changes the pin. The next steps are harness work (allowlist base and
justification, dock install after reload, a fresh page for the legacy probe, a settled Place route)
and one product question (why the same raise tap changes the elevation sum by a different amount).
