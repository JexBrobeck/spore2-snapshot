# M1 INTEGRATION PACKET — LIMITATIONS LIST (skeleton, unfilled)

**Author:** AbacusAI Bot (evidence and documentation steward, DIR-D178). **Task:** SESSION-PLAN-2026-12-05 §4, lane C item 2; DIR-D183.
**Status:** **SKELETON — NOT EVIDENCE.** Two limitations have since closed (M1-L01, M1-L04); see §1. Every section below is a slot with its requirements stated. Nothing here is a finding about the candidate M1 pin, because **there is no candidate M1 pin yet** (SESSION-STATE @ `a5e1ba2`: rows 5, 8 and 12 are open; rows 13–15 are "at the end").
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
| **M1-L01** | **Row 5 — "watching changes nothing" is true of the outcome, not of the bytes.** `watchFight` (`places.js:55`) re-runs battles until one matches the result the raid roll already decided, then `battleDone` pushes `planet.battles` and unshifts a town `events` entry. Watching therefore wrote a record. | **AB-18**, accepted DIR-D185; fixed by BATTLE-WATCH-PURITY-001 `a13933d`, GPT-approved, merged **`ad2db99`** (DIR-D191); 16/16 at both widths | **CLOSED at `ad2db99`** (DIR-D191). Was a real M1 row-5 defect; the strict reading now holds — watching writes nothing. |
| **M1-L02** | **Selecting an unexplored body creates a world.** `ensurePlanet` (`game.js:28–34`) constructs a `Planet` on first visit, with no claim and no confirmation. | **AB-19**, accepted DIR-D185 | Open; not assigned to a candidate. Recorded so M1's "nothing happens unasked" claims are scoped correctly. |
| **M1-L03** | **`data-danger` asked once per page, not every time**, on `bad45ff`. | **AB-01** (EX-G01) | Being closed by DANGER-GUARD-001 `f51906c` on `candidate/danger-guard-001`. **Its limitation travels with it:** GPT rates it **P2**, and the fix's test `v_danger_guard` covers **New planet and New solar system only**; Kill species and Wipe out all life share the marker and are retired only once EXPERIMENT is built. | **AB-14** |
| **M1-L04** | **Seven page-suite failures were pre-existing on `main` and all seven were stale tests, not regressions.** Named: **`v_ground`, `v_ledger`, `v_frame3`, `v_editor`, `v_b47`, `v_b48`, `v_stepclock`** — identical on `bad45ff` and `2fa2022`. Freebuff's triage `808bbe4` found every one stale; GPT returned four of them for narrow fixes. With the triage applied, the Director's dry run on `ad2db99` + triage passed **53/53** on the qualified Linux runtime. | **H-2** (DIR-D183 §2) for the process gap; names and the two-pin identity from the Director's post-merge run (DIR-D188); triage `808bbe4` (DIR-D189); dry run 53/53 (DIR-D191) | **RESOLVED for M1** (DIR-D191). The process rule stands: post-merge means the full model tier **and** the full page tier at both widths. **Not verified by Abacus** — I have run neither tier on any host; every figure here is the Director's run. |
| **M1-L05** | **Two carried limitations on WHY-SUBJECT** (WS-05 and the WS-F03 overlay reset). | SESSION-STATE row 7, DIR-D174 | Merged; carried, not fixed. |
| **M1-L06** | **A game-level `stage` field is not retained** — `powers.js` snapshot/restore drops unknown top-level fields. | SESSION-STATE row 10, SR-F02 | Not established for M1; a CELL-STAGE requirement. |
| **M1-L07** | **`t_gate_record` fails on Windows** with EPERM removing its temp repo (git repo owned by SYSTEM at the temp path). | my own run at `bad45ff`, `tests/t_gate_record.js:96` | Logged as a test-portability item. **The suite cannot be reported as green on Windows** while this stands; it is green on the qualified Linux runtime, which I have not run. |

---

## 2. Slots awaiting a pin or a run

| # | What it must contain | Why it cannot be written now |
|---|---|---|
| S1 | **Row 5 consolidated qualification** — whole-world fingerprint and RNG unchanged across a long passive watch, Roamer still effective, on the **final** pin | the pin does not exist; the run is Codex's, and M1-L01 tells it what "unchanged" must mean |
| S2 | **Row 8 shell** — harness r3 audit result and the shell build's own limitations (pinch-zoom is a hard Owner requirement) | r3 is *submitted* (`candidate/layout-shell-001-r3@e0ca84b`), not audited |
| S3 | **Row 12** — the final page-tier state at the pin, with the four returned-for-fix suites named as fixed or open | triage done (`808bbe4`: all seven stale); four returned to Freebuff for narrow fixes (CT-F01…F04); dry run 53/53. **The per-suite state at the pin is still to be recorded** |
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
| v2 | `7aa43e8` | DIR-D188: M1-L01 now names fix candidate `a13933d` (awaiting audit, still open); M1-L04 records the seven page suites by name and the `bad45ff` = `2fa2022` identity from the Director's run, replacing my earlier two-name, unverified wording |
| v3 | *(this commit)* | DIR-D191: **M1-L01 closed at `ad2db99`** (BATTLE-WATCH-PURITY, GPT-approved, 16/16 both widths); **M1-L04 resolved** — triage `808bbe4` found all seven stale, four returned for narrow fixes, dry run 53/53; S3 narrowed to the per-suite state at the pin |

---

## Provenance

| Field | Value |
|---|---|
| Commands | `git show origin/director/claude-001-induction:AI-COLLABORATION/director/SESSION-STATE.md` (read at `a5e1ba2`), `git show bad45ff:<path>`, `grep -n` |
| Evidence class | source inspection + SESSION-STATE reading. **No suite run, no page run, no browser, no qualified Linux runtime.** |
| Known Windows result cited | `t_gate_record` EPERM at `tests/t_gate_record.js:96` (my own earlier run at `bad45ff`) |
| Timestamp | 2026-12-05, America/Chicago (CST, UTC−06:00) |
