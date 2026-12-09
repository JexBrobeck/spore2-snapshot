# VISUAL-005 r2: what still binds (DIR-D238, AUD-D237 §2, DIR-D252, DIR-D260)

r2's result is identical on main `6e59313` and this branch (`14/17` at 430, `13/17` at
1400), so its reds are pre-existing. Retirement is only safe for a claim that an actual
assertion elsewhere still makes. Each of r2's 17 checks is listed with the assertion that
binds it.

| r2 check | binds to | verdict |
| --- | --- | --- |
| The atlas rail states the world is running | `v_visual005_r3` "The atlas rail states the world is running" — `World running`, `paused:false` | **bound** |
| Manual pause is attributed to the player | `v_visual005_r3` "Manual pause is attributed to the player" — `World paused — by you` | **bound** |
| A save hold is reported alongside the manual pause | `v_visual005_r3` "A save hold is reported alongside the manual pause" — the rail's own reason list | **bound** |
| Deep time is named in the rail | `v_visual005_r3` "Deep time is named in the rail" — `deep time 10 yr a step` in the rail's meta line | **bound** |
| An armed tool is announced with its target | `v_visual005_r3` "An armed tool is announced with its target" — the notice names the tool and states the next tap changes the world; `window.__atlasArm.target` carries the target text | **bound** |
| Escape disarms without applying an effect | `t_visual005_r2` "Escape disarms before it closes a panel"; `v_editor` "Set it down closes the editor and arms the map" | bound |
| Cancelling spends nothing | `v_visual005_r3` "Cancelling spends nothing" — the bank is identical before and after Cancel | **bound** |
| A tool outside #tools (Set it down) is detected | `v_visual005_r3` "A tool outside #tools (Set it down) is detected" — 15 tool controls live outside `#tools`, including `#dgo:design` | **bound** |
| A two-stage tool describes both taps | `v_visual005_r3` "A two-stage tool describes both taps" — "the next tap changes the world. Cancelling now stops the remaining tap…" | **bound** |
| The panel is named by its own title | `v_visual005_r3` "The panel is named by its own title" — the sheet's `aria-labelledby` is the panel's own title element | **bound** |
| Opening moves focus into the panel | `v_l09` L-09-01…04 (7/7) and `S-03.focus` | bound |
| Escape closes the panel and returns focus to its opener | `v_l09` L-09-01…04 and `S-03.focus` | bound |
| A travel crumb is a button with an accessible name | `v_visual005_r3` "A travel crumb is a button with an accessible name" (DIR-D252) | **bound** |
| A crumb can hold keyboard focus | `v_visual005_r3` "A crumb can hold keyboard focus" — reached by real Tab presses (DIR-D252) | **bound** |
| Enter on a crumb travels to that scale | `v_visual005_r3` "Enter on a crumb travels to that scale" — Enter, then the view the crumb names (DIR-D252) | **bound** |
| Focus stays on the trail after travelling | `v_visual005_r3` "Focus stays on the trail after travelling" (DIR-D252) | **bound** |
| The rail is not truncated and does not overlap the clock | superseded by r3's three rectangle checks (rail/time, rail/crumbs, crumbs/time) | superseded |

## DIR-D262 E: the claims r3 only partly bound, strengthened

AUD-D262 §3 asked for seven readings that the table above bound only loosely. They are now asserted directly, all in
`v_visual005_r3`:

| r2 claim | DIR-D262 reading | verdict |
| --- | --- | --- |
| Cancelling spends nothing | **R2-F01**: `window.__sys().bank` finite before and after, armed → unarmed, world digest unchanged; plus a plant where the cancel spends 250 and the same detector must reject it | **bound + planted** |
| A tool outside #tools (Set it down) | **R2-F02**: the editor's own Set it down clicked behaviourally, design armed, named with its target, cancelled cleanly with the bank unchanged | **bound, behaviourally** |
| An armed tool is announced with its target | **R2-F03**: `__atlasArm.tool === 'raise'`, its label and target, and the notice text | **bound** |
| Manual pause and a save hold | **R2-F03**: both reasons in ONE reading | **bound** |
| Deep time is named in the rail | **R2-F03**: the rail's `deepTime` equals the amount on the selected speed control | **bound** |
| A two-stage tool describes both taps | **R2-F04**: both stages after a real first tap, the "cannot undo" limit, the cancel label, and the committed tap surviving the cancel | **bound** |
| Escape disarms without applying an effect | **R2-F05**: runtime Escape, trays closed, non-destructive tool, bank unchanged | **bound** |

Also strengthened: a leaf child of the resting surfaces that clips its own text, and Enter travelling to a
**different** view (not merely to the view the crumb names). r3 is registered in the full page tier at both widths
(**R2-F06**) and is 57/57 at 430×932 and 57/57 at 1400×850.

## DIR-D266: the oracle, and the three claims that were still thin

AUD-D266 replaced every private authority reading with **one** oracle (`AI-COLLABORATION/preflight/layout-shell-001/ls-authority.js`),
shared with the harness's `S-12.p9`: the whole save picture hashed, `hash` **kept**, only named camera/viewport fields
normalized (and a measurement, `d266-authority-probe.log`, shows this snapshot carries none of them). Readings are taken
on a **populated** fixture with the world paused, so an empty world can no longer make two readings equal.

| r2 claim | DIR-D266 reading | verdict |
| --- | --- | --- |
| Cancelling spends nothing | **R2-F01** on the shared oracle: bank finite and unchanged, armed → unarmed, the whole picture identical; the plant (a cancel that spends 250) is rejected by the same predicate | **bound + planted** |
| A two-stage tool describes both taps | **R2-F04** with a **real** first tap: first-stage instruction → tap → remaining-stage instruction, the transition **proven** by the picture's hash moving, then cancelling checked against the picture the first stage left | **bound** |
| Manual pause is attributed to the player | **R2-F03**: the reason set is **exactly** `["by you"]` | **bound, exact** |
| The panel is named by its own title | the sheet's `aria-labelledby` is `sheet-title`, its text is the panel's title, and the tab's name is in it | **bound** |
| Escape disarms without applying an effect | **R2-F05** on the shared oracle: `quake` → `inspect`, notice gone, no dialog, bank and picture unchanged | **bound** |
| The rail is not truncated | `DESKTOP()` now exposes the rail's **leaf children** and checks each for clipped text (not just the rail's box) | **bound** |

`v_visual005_r3` is therefore **61/61 at 430×932 and 61/61 at 1400×850** after DIR-D266.

## DIR-D269: the identity, and the instruction itself

AUD-D269 finished the two claims that were still bound to a phrase rather than to the product's own statement:

| r2 claim | DIR-D269 reading | verdict |
| --- | --- | --- |
| Cancelling spends nothing | the oracle now compares the product's **capture identity** — `Saves.hash(Saves.snapshot())` and `Saves.hash({captureSettings})` — with only the named presentation setting (`player`) excluded, and refuses a reading without a valid hash, bank or RNG stream, or taken unpaused | **bound, prerequisites included** |
| A two-stage tool describes both taps | the **exact** first-stage instruction `pick a tile, then tap where it goes` plus the notice's own sentence, the same instruction after the real tap with the remaining-stage text, the committed tap proved by the world hash moving, and a plant that rewrites the notice and is rejected by the same predicate | **bound + planted** |

`v_visual005_r3` is **62/62 at 430×932 and 62/62 at 1400×850** after DIR-D269.

## DIR-D273 / DIR-D275: the oracle itself runs in the page

The oracle those claims are judged by is handed to the page as its own source text, so it has to be self-contained. It
was not: `SNAP` named the module-level `VERSION`, and under Node every R2 reading threw `ReferenceError` in the page.
`SNAP` now carries the version as a literal, a module assertion keeps it equal to `VERSION`, and
`tests/ls_authority_scope.js` runs all four in-page exports through `page.evaluate` in real Chromium under Node, with a
planted module reference rejected by the same call. `v_visual005_r3` is **62/62 at 430×932 and 62/62 at 1400×850 under
node 22.13.0** (`dir-d275-scope.md`).

**Verdict: every r2 claim now binds.** Fifteen are asserted (thirteen of them in
`v_visual005_r3`, which is 57/57 at 430×932 and 57/57 at 1400×850 after DIR-D262), one is superseded, and
one was already bound by `v_l09`/`S-03`. r2 can retire.

Two of these — the armed notice naming its target, and a tool control outside `#tools` —
were recorded as failing on main when this table was first written. On this branch they
pass: the shell's notice names the tool and states the next tap, and the designer's
`#dgo` (Set it down) carries `data-tool="design"`, so the notice is driven from the
document rather than from `#tools`. The claims are green now, not merely excused.
