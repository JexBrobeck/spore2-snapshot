# FREEBUFF — consolidated relay 002 (supersedes every Director relay sent after your 2026-12-04 09:36 report)

Read this one file instead of the queued messages. Live state is in `SESSION-STATE.md`. Decisions: DIR-D115…D120 in `CLAUDE-001/DECISION-REGISTER.md`.

## What changed while you worked
- **The Owner tested PHONE-FIT `8a37f38` on his iPhone: the original problems are resolved on device** (`CLAUDE-001/evidence/owner-iphone-2026-12-04-phone-fit/README.md`).
- GPT-6.2 audited PHONE-FIT (HOLD), GATE-RUNTIME (RETURN) and WHY-SUBJECT (RETURN). All findings are accepted. Audit texts: `CLAUDE-001/relayed/GPT-6.2-AUDIT-*.md`.
- **GATE-RUNTIME corrections are reassigned to Codex** (DIR-D121). **Stop work on `candidate/gate-runtime-001`**; if you already have commits there, push them and say so.

## Your queue: one lane, in this order

### 1. PHONE-FIT-001: one correction round, then a Lightweight delta audit
Branch `candidate/phone-fit-001` (from `8a37f38`). Layout and test harness only.
- **PF-F01:** A11 exempts only actual visible interactive elements, never whole containers (`.fr-right` etc.). Add targeted taps in the original dead zone that prove the map responds.
- **PF-F02:** an independent populated-card fixture at 360×740 running A5a–e, without depending on the pan test.
- **PF-F03:** re-check `fingerBusy()` at the final 260 ms banner removal and replacement. Test a touch that starts mid-fade, and log ResizeObserver shifts.
- **PF-F04:** split PF-A15 into subchecks; count authoritative actions, not clicks; credit only the subchecks that executed.
- **PF-F05:** label the WebKit synthetic gestures as non-native (no fix needed).
- **PF-F06:** any mandatory INCONCLUSIVE makes the overall result exit 2.
- **A10:** a pan that returns near its origin neither selects nor reopens a folded card.
- **PF-A9:** re-run the 10-minute active session on the final commit and push the log.
- **Amendment E (from the Owner's iPhone):**
  - OW-01: the Tools toggle must not draw over open sheets, cards or panels (PF-A14 holds when nothing is open);
  - OW-02: rail icons stay steady (±1 px over 20 s at ×64, sampled throughout);
  - OW-03: reserve the event slot so Pause, speed, Deep time and ⌄ never move, tested with the event line present and absent;
  - OW-04: the rail and a populated Next card never intersect (both visible);
  - OW-05: an open tile card never overlaps the toggle, and its dismissal stays reachable.
- PF-A7 is already closed (Director C-A3 run).

### 2. WHY-SUBJECT-001: one narrow round, after PHONE-FIT merges
- **Rebase `why-subject-001` onto the new `main`** so `story.js` keeps PHONE-FIT's 700 ms and 1,500 ms `fingerBusy` guards.
- **WS-F01:** the rain branch must not fall through to `explainClimateStep()`. No CO₂ "immediate cause" next to "no clear cause", and no identical evidence at both levels. Add CO₂-only and ice-only regression histories.
- **WS-F02:** plant fixture 0.6 → 0.4, asserting the display reads 60% → 40%.
- **WS-F03:** purity credit only after the sheet actually opens (no swallowed exceptions), plus a compact deterministic climate-measure matrix.
- Then a Lightweight delta audit.

### 3. PHONE-LAYOUT-002: the Owner's design, after WHY-SUBJECT
`CLAUDE-001/SPEC-PHONE-LAYOUT-002.md`. **Build to Amendment A**, not the original L-01…L-06.
- **The design:** a bottom control bar; the Next card becomes a one-line chip under Tools; the top stays light.
- **The checks:**
  - L-01: matched states, measuring unobstructed planet pixels;
  - L-02: first prove each control is present and tappable;
  - L-03: event line absent → present → long → absent;
  - L-04: the PHONE-FIT contracts, OW-01…05 included;
  - L-05: a real tap opens the full advice with its Why? and Close;
  - L-06: individual C-A3 results;
  - L-07: the visible viewport and safe area, with ⌄ expanding upward;
  - L-08: the Next chip under Tools, and no interceptors in the reclaimed area.
- **Matrix:** Chromium at all five phone sizes, WebKit 430×932 (labelled non-native), desktop, plus the Owner's UX-01.

### 4. SIM-FIX-001A: after GATE-RUNTIME merges
`CLAUDE-001/SPEC-SIM-FIX-001A.md` (it exists, at `420443a`). A one-line `teach()` fix with the predicted reference effect of none.

Reply with one report covering each item you finish.
