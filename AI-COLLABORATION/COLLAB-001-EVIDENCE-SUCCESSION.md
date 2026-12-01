# COLLAB-001 — Evidence succession register

**Archive record**

| Field | Value |
|---|---|
| Document | Evidence succession register |
| Path | `AI-COLLABORATION/COLLAB-001-EVIDENCE-SUCCESSION.md` |
| Revision | 1 — first succession, BOOT-001 |
| Baseline implementation | `2caed7592d12c417c87a0affb346bd037c8e2f56` (retained, historical) |
| Successor implementation | `2b21e91bb0c05656c61cf00b2b518e388a6a0550` (integrated; identity target for outstanding M1 verification) |
| Evidence integration | `a081acd97a6fdb97b3968f7c0831141622c1d9c3` (cherry-pick of approved `dadf124c4334187d7bbcadec2649856b0f4575d9`) |
| Integration commit | `2b21e91bb0c05656c61cf00b2b518e388a6a0550` — merge of `boot-001-frame-init` at `860d341` |
| Audit retargeting | reported in the delivery message; `git log --follow -- AI-COLLABORATION/reference/audit-tools/lib/audit.js` |
| Approval status | Record of succession. **M1 acceptance remains withheld.** |
| Outstanding | Every PERF-002 measurement still to be taken against the successor (§4) |

---

## 1. Two identities, kept apart

| SHA | Role | Consequence |
|---|---|---|
| `2caed7592d12c417c87a0affb346bd037c8e2f56` | **baseline** — what all earlier evidence was collected against, and the source of the acceptance criteria (`M1_BASELINE`) | Never an identity check. Retained so historical evidence keeps a truthful provenance |
| `2b21e91bb0c05656c61cf00b2b518e388a6a0550` | **successor** — the accepted BOOT-001 integration; the frozen identity target (`FROZEN_M1`) | Any new measurement is M1 evidence only when `productionMatchesFrozen` is true against it |

The two are not interchangeable, and nothing in this register permits a number measured on one to be reported
against the other.

## 2. The authorized difference, exactly

`git diff 2caed75 2b21e91 -- . ':(exclude)AI-COLLABORATION'` names **two files**:

- `loop.js` — `let frame = 0, aTick = 0;` is declared before `window.__sys` is published and before the initial UI and
  drawing calls, so the counters are initialized before anything can read them.
- `index.html` — the game's parts load on `DOMContentLoaded` instead of after `rAF` plus a 30 ms timer, so every
  parser-inserted dependency (notably `saves.js`) has run first.

Outside production, the integration adds `tests/v_boot_order.js` and `AI-COLLABORATION/BOOT-001-STARTUP-ORDER.md`.
No other test, fixture, diagnostic, threshold, save format or reference hash moved. The integrated production and
test files are byte-identical to those independently verified at `860d341`.

## 3. Evidence classes

### 3.1 Collected against the original baseline — historical, unchanged

`AI-COLLABORATION/renders/collab-001-m1-2caed75/`: the checkpoint, `MANIFEST.md`, and the captures and records taken
on `2caed75` — `C1-high`, `C1-low`, `desktop-D1`…`D8`, `phone-D2`, `phone-D3`,
`M2-mobile-organism-FAILED-…`, `surface-1400`, `surface-400`, `D5-rendered-frame.json` — together with the PERF-002
blocked execution artifacts (`PERF-002-EXECUTION-2026-11-30.md` and both raw JSON results at tooling `6b34063f`).

These are baseline evidence. They are not successor evidence and are not relabelled here.

### 3.2 Independently reproduced against the successor

| Deposit | What it is | Result |
|---|---|---|
| `renders/collab-001-boot-001-r1-860d341/` | Six startup launches and two 3D smoke launches on `860d341` | 102/102 and 52/52 assertions; eight processes exited 0; zero page errors; readiness 1560–2286 ms |
| `renders/collab-001-boot-001-15fb9a9/` | The earlier campaign that exposed the premature-observation defect | 1 pass / 5 fail on the old test, zero page errors — the observation that led to R1 |
| `renders/collab-001-perf-002-win-0643a5d/` | The tooling correction run on Windows | 87/87 self-test checks on the platform that had been failing |

### 3.3 Applicable without renewal, and what that does and does not mean

The two-file difference is startup ordering. It cannot change what the renderer draws, what the simulation computes or
what a placed object looks like, so the baseline captures of those subjects remain valid **as baseline evidence**, and
the historical regression campaign does not have to be repeated wholesale. That is an argument about the diff, not a
re-issue: no baseline capture becomes successor evidence by this argument, and each one is still only evidence for the
SHA it names.

This applies to the C1 sheet, D1–D8, the GATE surface runs (26/26) and the phone-emulation captures. The recorded
`M2-mobile-organism-FAILED-…` image remains a recorded failure, not an exception.

### 3.4 Requires renewed measurement against the successor

- **All five M1 criteria** — desktop standing p99 ≤ 33 ms, no frame over 100 ms in the descent, geometry return ±5,
  heap growth under 10 MB, no monotonic accumulation. None has ever been measured; PERF-002 was blocked before it
  reached a fixture.
- **3D functionality on anything other than the two tested viewports** — 1400×850 desktop and 400×850 emulated passed;
  physical mobile hardware remains unverified.
- **Any capture that must be attributed to the successor** — a capture is evidence for the SHA in its own record, so a
  successor figure requires a successor run.

### 3.5 Previously unresolved or failed

| Item | State |
|---|---|
| D4 plant/fungus close-up | Partial only; no qualifying standalone capture |
| D7 night state | Unavailable under authentic tested conditions; nothing manufactured |
| Raw benchmark matrices | Emitted to a transcript, never written to disk |
| Raw full-regression output | Same — transcript only |
| Knockout raw process output | Missing as a standalone file |
| Physical mobile hardware | Unverified |
| The "eighteen page errors" chain | **Not established.** The checkpoint describes eighteen; the preflight JSON holds one error and no stack, and its listener attaches after navigation. Both defects are confirmed to have existed; their order and count are not |
| PERF-002 measurements | Never produced; the run was invalidated by the Windows Git defect, since corrected |
| M1 acceptance | Withheld |

## 4. What is next

The successor is the identity PERF-002 must now run against: preflight, then the three measurement tools, on Windows,
where the corrected Git execution is exercised. A green run evaluates the five criteria against `2b21e91`; it does not
grant M1 acceptance, which needs those criteria plus the visual record and independent verification.

## 5. Rules this register keeps

- No historical evidence is relabelled, rewritten or backfilled.
- The baseline SHA stays retrievable and stays the criteria source.
- A measurement names one implementation; claiming another is a validity failure, not a clerical one.
- Succession is a change of identity target, never a change of acceptance specification.
