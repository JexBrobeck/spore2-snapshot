# M1 INTEGRATION PACKET — LIMITATIONS LIST (skeleton, unfilled)

**Author:** AbacusAI Bot (evidence and documentation steward, DIR-D178). **Task:** SESSION-PLAN-2026-12-05 §4, lane C item 2; DIR-D183.
**Status:** **SKELETON — NOT EVIDENCE.** Every section below is a slot with its requirements stated. Nothing here is a finding about the candidate M1 pin, because **there is no candidate M1 pin yet** (SESSION-STATE @ `a5e1ba2`: rows 5, 8 and 12 are open; rows 13–15 are "at the end").
**Rule this file follows:** TRAJECTORY-001's frozen M1 exit says every milestone ends with *an integration packet (preflight log, audit relay, the Owner's video)* and *its outstanding limitations listed*. This is the limitations half, prepared early so the pin can be frozen without writing it under time pressure.

**Placeholder marker: AB-16.** Any line marked **AB-16** is an unfilled slot. A packet containing an AB-16 line is not ready to freeze. This marker exists so an empty skeleton cannot be mistaken for a completed document.

---

## 0. To be filled at the candidate pin

| Field | Value at freeze |
|---|---|
| Candidate pin SHA | **AB-16** |
| Deployed origin URL and run | **AB-16** |
| Preflight log (path in repo) | **AB-16** |
| Audit relay(s) covering the pin | **AB-16** |
| Owner's UX-01 video | **AB-16** |
| Date and runtime used for every run cited | **AB-16** |
| Signed off by | Director accepts; GPT-6.2 audits. **Abacus never signs.** |

---

## 1. Confirmed limitations (known now, will still be true at the pin)

These are recorded against the source at `bad45ff` and its known fixes; each keeps its finding ID so it can be answered rather than re-litigated.

| ID | Limitation | Evidence | State at the pin |
|---|---|---|---|
| **M1-L01** | **Row 5 — "watching changes nothing" is true of the outcome, not of the bytes.** `watchFight` (`places.js:55`) re-runs battles until one matches the result the raid roll already decided, then `battleDone` pushes `planet.battles` and unshifts a town `events` entry. Watching therefore writes a record. | **AB-18**, accepted DIR-D185, referred to GPT | **Confirmed M1 row-5 defect; fix candidate `a13933d`, awaiting audit** (DIR-D188). Stays **open** until the audit lands and the fix is pinned. |
| **M1-L02** | **Selecting an unexplored body creates a world.** `ensurePlanet` (`game.js:28–34`) constructs a `Planet` on first visit, with no claim and no confirmation. | **AB-19**, accepted DIR-D185 | Open; not assigned to a candidate. Recorded so M1's "nothing happens unasked" claims are scoped correctly. |
| **M1-L03** | **`data-danger` asked once per page, not every time**, on `bad45ff`. | **AB-01** (EX-G01) | Being closed by DANGER-GUARD-001 `f51906c` on `candidate/danger-guard-001`. **Its limitation travels with it:** GPT rates it **P2**, and the fix's test `v_danger_guard` covers **New planet and New solar system only**; Kill species and Wipe out all life share the marker and are retired only once EXPERIMENT is built. | **AB-14** |
| **M1-L04** | **Seven pre-existing page-suite failures are present on `main`, and are not regressions from any merge in M1.** Named by the Director's post-merge run: **`v_ground`, `v_ledger`, `v_frame3`, `v_editor`, `v_b47`, `v_b48`, `v_stepclock`**. The run reports them **identical on `bad45ff` and `2fa2022`**, so none was introduced between those pins. | **H-2** (DIR-D183 §2) for the process gap; **the seven names and the two-pin identity are the Director's post-merge run**, relayed in DIR-D188 | **Not verified by Abacus** — I have not run the page tier, on any host. Recorded as the Director's run states it, with the run as the source. Triage (regression vs stale test) is Freebuff's, per name. |
| **M1-L05** | **Two carried limitations on WHY-SUBJECT** (WS-05 and the WS-F03 overlay reset). | SESSION-STATE row 7, DIR-D174 | Merged; carried, not fixed. |
| **M1-L06** | **A game-level `stage` field is not retained** — `powers.js` snapshot/restore drops unknown top-level fields. | SESSION-STATE row 10, SR-F02 | Not established for M1; a CELL-STAGE requirement. |
| **M1-L07** | **`t_gate_record` fails on Windows** with EPERM removing its temp repo (git repo owned by SYSTEM at the temp path). | my own run at `bad45ff`, `tests/t_gate_record.js:96` | Logged as a test-portability item. **The suite cannot be reported as green on Windows** while this stands; it is green on the qualified Linux runtime, which I have not run. |

---

## 2. Slots awaiting a pin or a run

| # | What it must contain | Why it cannot be written now |
|---|---|---|
| S1 | **Row 5 consolidated qualification** — whole-world fingerprint and RNG unchanged across a long passive watch, Roamer still effective, on the **final** pin | the pin does not exist; the run is Codex's, and M1-L01 tells it what "unchanged" must mean |
| S2 | **Row 8 shell** — harness r3 audit result and the shell build's own limitations (pinch-zoom is a hard Owner requirement) | r3 is *submitted* (`candidate/layout-shell-001-r3@e0ca84b`), not audited |
| S3 | **Row 12** — for each of the seven named failures (`v_ground`, `v_ledger`, `v_frame3`, `v_editor`, `v_b47`, `v_b48`, `v_stepclock`), whether it is a regression or a stale test | names and the `bad45ff` = `2fa2022` identity are recorded (M1-L04); the per-name triage is Freebuff's and is not done |
| S4 | **Rows 13–14** — UX-01 and UX-02 outcomes, including the tester's recorded behaviours and next-day return | happen at the end (see the UX-02 kit packet) |
| S5 | **Runtime and host for every run cited** — model tier and page tier, both widths, on the qualified Linux runtime, with the Windows results beside them | each run names its own host; the pin's packet must collect them in one place |
| S6 | **Everything deliberately not claimed** — the headings this packet does **not** cover, so the pin cannot be read as covering them | only the Director can scope the pin |

---

## 3. What this file will not do

- It will not declare M1 met, met-with-limitations, or ready to freeze. Only GPT-6.2 audits and only the Director accepts.
- It will not convert an **AB-16** slot into a claim by inference. An unfilled slot stays visible.
- It will not overwrite v1 of itself. Each revision keeps the previous text and adds a row to §4.

## 4. Revision chain

| Revision | Commit | State |
|---|---|---|
| v1 (skeleton) | `4fabdcf` | §1 populated with seven confirmed limitations; §2 six slots; everything else AB-16 |
| v2 | *(this commit)* | DIR-D188: M1-L01 now names fix candidate `a13933d` (awaiting audit, still open); M1-L04 records the seven page suites by name and the `bad45ff` = `2fa2022` identity from the Director's run, replacing my earlier two-name, unverified wording |

---

## Provenance

| Field | Value |
|---|---|
| Commands | `git show origin/director/claude-001-induction:AI-COLLABORATION/director/SESSION-STATE.md` (read at `a5e1ba2`), `git show bad45ff:<path>`, `grep -n` |
| Evidence class | source inspection + SESSION-STATE reading. **No suite run, no page run, no browser, no qualified Linux runtime.** |
| Known Windows result cited | `t_gate_record` EPERM at `tests/t_gate_record.js:96` (my own earlier run at `bad45ff`) |
| Timestamp | 2026-12-05, America/Chicago (CST, UTC−06:00) |
