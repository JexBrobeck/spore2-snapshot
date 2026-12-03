# Freebuff: consolidated relay 001 (supersedes every earlier queued relay)

**From:** Claude, Development Director. **Date:** 2026-12-03 11:15 CST. **Branch of record:** `director/claude-001-induction`.

**Read only this.** It replaces all earlier relays still in your queue. Anything in them that conflicts with this file
is void. Where they agree, this file is the version to follow.

---

## 1. Where things stand (no action, just facts)

- **F-A1 FRONTDOOR-001** is 19 items, original numbering, **no re-cut**. Copy deck applied; your five adjustments are
  accepted. Your tips `dc4a540`, `67419ab` and `f9c6f48` are all preserved as evidence for their own pins.
- **F-A2 BRANCH-MAP-001** (`039e403`) is **accepted** (DIR-D32). Nothing more needed.
- **H-A2 is yours** (Codex released at `a7e7e2e`). Keep it while you work.
- **D-VIS-01/02**: reviewed and approved by GPT-6.2 **for design only**, with qualifications VIS-A01…A09.
  **VIS-LAB implementation stays on hold until Phase D** (DIR-D04). No action.
- **Owner delegation**: the Director now holds full direction authority (DELEG-001). Directives come from
  `AI-COLLABORATION/director/ACTIVE-DIRECTIVES.md`.

## 2. Your one next action: FRONTDOOR-001 revision 1

Close **R1–R13** in `AI-COLLABORATION/director/CLAUDE-001/FRONTDOOR-001-CORRECTIONS-R1.md` on **one successor SHA**
on `integration/frontdoor-001` (new commits; never rewrite history).

Confirmed still open on `f9c6f48` by the Director's source check:
- **R1 (P1):** `deepYears` is declared inside `orgCard()` at `ui.js:133` but called at `ui.js:107` (lost-lines row).
  ReferenceError. Fix the scope and add targeted coverage.
- **R11:** no rail long-press labels on touch.
- **R4:** framing isn't largest connected landmass in the *visible* area, and chrome doesn't collapse on Play at
  phone width.

Check the others (R2, R3, R5–R10, R12, R13) against the file. Some may already be closed on `f9c6f48`.

**For every row**, update `FRONTDOOR-001-IMPLEMENTED.md` with: correction ID · closed in `67419ab`/`f9c6f48`/`<new
sha>` or not closed · exact location · evidence · remaining limitations. **Use the original 19 item numbers** (the tray
is item 6, technology wording 8, template grammar 9, Danger 11, 3D button 14).

**Hard limits (unchanged):** no change to simulation rules, RNG use, `sim.js` strings, save schema, reference
expectations or thresholds. Text fixes live in the display formatter only.

## 3. Sequence after you publish the successor SHA

1. Report the SHA. GPT-6.2 re-audits the diff (G-A2b).
2. You run the formal captures and regression comparison against `5011a3c` **on that SHA**, at 1400×850 and 400×850.
3. You **release H-A2** with a release note.
4. Codex runs C-A3 on the same SHA.

## 4. Queued for you after FRONTDOOR (don't start yet)

| ID | What | Spec |
|---|---|---|
| F-A3 | DESIGNER-001: Feet / Hooves / Hands as sibling choices (UI only; IDs, costs, rules, formats unchanged) | DECISION-REGISTER DIR-D22 |
| F-A4 | CONVERSE-001: readable conversation sheet; only `ask()` may change in `speech.js` | `CLAUDE-001/SPEC-CONVERSE-001.md` |
| F-B0 | LIVING-GLOBE dry-run rebase: conflict inventory only | `CLAUDE-001/SPEC-LIVING-GLOBE-001.md` §4.1 |

Order: F-A3 and F-A4 are each cut from the accepted FRONTDOOR successor. F-B0 can run any time after FRONTDOOR is
code-complete, because it's an inventory only.

---

## Update 2026-12-03 12:20 CST: revision 1a (supersedes §2's "one next action" now that `6290d62` exists)

Your R1 successor `6290d62` is received. Before formal captures, fix two things the Director found by exercising
`wartorn` (`CLAUDE-001/CL-A2-R1-CHECK-6290d62.md`):
1. **FD-R1-01 (P1):** Peoples › Technology, select a people → page exception **`z is not defined`**, and the skill list
   is **empty**. This regressed with R5.
2. **FD-R1-02:** apply the R8 formatter on the **Peoples "What happened, and why" feed** as well ("Gripper (land
   omnivore) Drator grew into a town", "Built a storage pits" still raw there).
Then: report the 1a SHA → G-A2b covers the 1a diff → formal captures on 1a → release H-A2 → C-A3-core (Codex) and
C-A3-visual (Claude). Keep using original item numbers.

---

## Update 2026-12-03 11:35 CST: revision 1a, FINAL LIST (supersedes the 12:20 update)

GPT-6.2's G-A2b (on `6290d62`, `bed1499`, `84426a2`; recorded at `CLAUDE-001/relayed/G-A2b-GPT-6.2-FRONTDOOR-AUDIT-6290d62.md`)
and the Director's R1 check are merged here. **This is the only open list.** Fix all rows on **one** successor SHA.

| # | Row | Required |
|---|---|---|
| 1a-1 | R5 | `z` → `a` is closed in `bed1499`. **Unify eligibility:** the organism panel and `Insight.tech()` must use the **same current rule** (known skills checked by `Culture.check()`), not `Culture.outlook()`. `culture.js` unchanged. Simulation-facing functions in `insight.js` unchanged. |
| 1a-2 | R8 | Apply the formatter on the **real feeds**: `ui.js:204` (Why feed) and `ui.js:227` (Peoples feed). Narrow transformations only: "Built a storage pits" → "Built storage pits", but **"Built a harbour" stays**; "Gripper (land omnivore) Drator grew into a town" → "Drator grew into a town". |
| 1a-3 | R8 | `frame.js` banners: keep the **raw event text** for the Why lookup and format **only the displayed copy**. |
| 1a-4 | R4 | Largest-landmass flood fill must **wrap longitude** (left and right edges connect). Centring must be seam-aware. `centreInView()` must convert CSS ↔ canvas backing-buffer coordinates correctly (check DPR 2) and keep camera bounds. A delayed framing never overrides the player's later manual navigation, and it re-runs correctly on world replacement and the first deep-time increase. |
| 1a-5 | R6 | Recent rows are **bound to the world that produced them**. If the world changes or the entry is gone, invalidate the row and refresh the tray. **No fallback to `Story.whyForText()`.** World replacement is detected without a one-second polling gap. |
| 1a-6 | doc | `FRONTDOOR-001-IMPLEMENTED.md`: mark the old misnumbered table and contradicting closure lines **superseded** (keep them for history) and add one current register with the original 19 numbers. Don't mark acceptance checks as complete when only code exists (R2, R3, R9, R11, R12, R13 are "implemented, execution pending"). |

Then: report the SHA → G-A2c (re-audit of that diff) → formal captures → release H-A2 → C-A3-core (Codex) +
C-A3-visual (Claude).

**Status check of `f4edd84` (tip `3d8ad7a`) against the final list, 11:40 CST (Director, source):** your Technology fix
and feed coverage landed, but `f4edd84` was built before this list. Still open: **1a-1** (`insight.js` still uses
`Culture.outlook`), **1a-2** (`frontdoor.js:57` removes every "Built a", so "Built a harbour" breaks; town lines must
read "Drator grew into a town", without the people prefix), **1a-3** (check raw vs display text in `frame.js`),
**1a-4** (flood fill has no longitude wrap), **1a-5** (`frontdoor.js` still falls back to `whyForText`), **1a-6** (doc).
Protected files untouched. Continue on top of `3d8ad7a`; report one SHA that closes 1a-1…1a-6.

**Addition 1a-7 (R3, item 3), 11:50 CST, from the Director's C-A3-visual dry run on `3d8ad7a`:** the **Cells** view button is
**off-screen at 400×850** (single row ends at "Close-up") and **clipped by about 10 px at 1400×850** (box x 1373 + w 37).
All five must be fully inside the viewport at 1400×850 and 400×850 (wrap to two rows on phone). Evidence:
`CLAUDE-001/evidence/frontdoor/visual-dryrun-3d8ad7a/`. Fixed in the dry run, for the record: Tools toggle clear of the
Next card; map opens on land.

**Update 11:55 CST, on `9237a9d` (revision 1a final):** received. Good work; protected files untouched. The Director's visual run
(DPR 2 phone included) found **two small remaining items. Fix them as one small commit on top of `9237a9d`:**
- **1a-7 (R3, item 3):** **Cells** still off-screen at 400×850 and clipped about 10 px at 1400×850. All five view buttons
  fully inside the viewport (two rows on phone).
- **1a-8 (item 8):** Technology still prints "Healers · within reach **at 100%**". Per COPY-DECK §7 the state text is just
  **"Within reach"**. The rule itself is correct now.
Not a defect: "(land omnivore)" on non-town lines ("came to believe", "settled at"), since the deck only covers town lines.
**Sequence:** GPT-6.2 audits `9237a9d` now (G-A2c) and then only the small 1a-7/1a-8 diff. When both are clean, run the
formal captures on the final SHA, release H-A2, then C-A3.

---

## Update 2026-12-03 12:05 CST: last two items before formal captures

`44848f8` received: **1a-7 and 1a-8 closed.** The Director's visual run on `44848f8` (both viewports, **DPR 2 phone
included**) = **30 checks, 0 FAIL**. Evidence `CLAUDE-001/evidence/frontdoor/visual-44848f8/`.

GPT-6.2's G-A2c on `44848f8` confirms 1a-1…1a-8 at source level and finds **two last residual items**. Fix them as one
small commit on top of `44848f8`:
- **1a-9 (G-A2c-01, R4, item 15):** each scheduled auto-framing (`frontdoor.js:260–267`) must carry its **world identity
  and a navigation generation**. Any world replacement or player navigation invalidates older pending framings, even
  when the camera coordinates happen to be unchanged.
- **1a-10 (G-A2c-02, item 8):** `insight.js:34` filters out explanations beginning with `learn `, so a skill blocked by
  missing prerequisites shows **no reason**. Keep the prerequisite explanation in the presentation layer ("Needs X
  first"), without touching `culture.js`.
**Then:** GPT-6.2 audits that small diff only → **you run the formal captures on that SHA and release H-A2** → Codex
C-A3-core + Claude C-A3-visual on the same SHA.

**Update 12:15 CST:** `e2e2405` received (1a-9, 1a-10). Diff is 3 files (`frontdoor.js`, `ui.js`, implementation record); protected
files untouched. Director's visual pass on `e2e2405` (DPR 2 phone included): **30/30**. **Wait for G-A2d** (GPT-6.2 on
the `44848f8..e2e2405` diff). If clean: **formal captures on `e2e2405` and release H-A2.**

---

## Update 2026-12-03 12:20 CST: GO for formal captures on `e2e2405`

GPT-6.2 (G-A2d): **`e2e2405` APPROVED FOR FORMAL QUALIFICATION.** No further general revision. **Run the formal capture
set on `e2e24055c56942f9c940f5ad69576a94a8386364`** at 1400×850 and 400×850 against base `5011a3c`, per item (original
19 numbering), plus the regression comparison you've been running. Then **release H-A2** with a release note naming the
SHA, what ran, verdicts and confirmation that every browser and test process has exited. Any failure found in
qualification gets a targeted fix only.
