# Session plan, 2026-12-11 evening: F0-EXIT to M3 BUILD admission

**Basis:**
- F0-EXIT-001 r2 with addenda 1 and 2, register through DIR-D385.
- Main `96621343a88f606a15ce3c67a7aba253ddcc6926`, the proposed M1 pin.
- Closed: A2 (DIR-D369), A3 (GPT-R46, DIR-D377), A4 (DIR-D372), A6b (DIR-D368/D370).
- Open: A1, A5, A7, A8.
- Relay: COURIER-002 v1. Abacus and Sentinel are delivered automatically; GPT, Freebuff and Duet are carried by the Owner; Codex is held for usage reasons.

## What is left
| Item | Remaining work | Who |
|---|---|---|
| A1 row 5 | Long-watch run plus the BW-N01 whole-save and RNG check on 9662134 (WPQ-N02, BW-N01; M1-L09) | Director runs, under a GPT-reviewed protocol |
| A1 row 10 | The save chain (old to new to old) re-run with new build = 9662134 (chain-r2 method, DIR-D153) | Director, same protocol |
| A1 row 12 | Deployed-origin identity: Pages serves exactly the 9662134 files; Freebuff's `ORIGIN=` runner against Pages | Abacus (Windows; it can reach Pages) |
| A1 row 13 | UX-01: the Owner's 10-minute iPhone session on the deployed pin, on video | Owner |
| A1 row 14 | UX-02: one uncoached first-time human tester, on the DIR-D202 sheet | Owner finds the tester |
| A1 row 15 | Freeze the pin; write the M1 integration packet and limitations | Director |
| A5 | A qualified fixture inventory on the pin (settled, realms, mature): §7 fields, fixture hash, runtime identity, fingerprints, completed-step evidence and playable-window feasibility (M3-RDY-F01, F05); GPT adopts a fixture | Director, under a GPT-reviewed protocol |
| A7 | Acceptance harness, tests first, with planted controls (SPEC-M3 r4 §9 S3-A01..A12, OBS-NEW-r1, A2/A4 adopted texts) | Freebuff designs now, builds after A5 |
| A8 | Director authorization | After A1 to A7 and GPT's audit |
| Check | VISUAL-005 r2 disposition (F0-EXIT B) | Sentinel, read-only |

## Wave 1, starting now (independent work, in parallel)
1. **Director:** write M1-FREEZE-RUN-PROTOCOL (rows 5, 10, 12) and A5-FIXTURE-INVENTORY-PROTOCOL, then send both to GPT for review before any run.
2. **Abacus (automatic):** the row-12 identity check. Read-only, raw results; no installs and no reruns.
3. **Sentinel (automatic):** the VISUAL-005 r2 disposition check.
4. **Freebuff:** the A7 harness design: a test list mapped to each acceptance row, planted controls, failing-first order. Design only, no code.
5. **Duet:** plain-English Owner kits for UX-01 (iPhone session steps) and UX-02 (how to run the tester session from the DIR-D202 sheet, with no coaching).
6. **GPT:** this plan, for information; the protocols follow.
7. **Owner:** line up a first-time tester and a 10-minute window for the iPhone session. Both run only after rows 5, 10 and 12 pass.

## Wave 2
- GPT approves the protocols.
- The Director runs rows 5 and 10 and the A5 inventory on the qualified Linux host: Node 24.23.0, Chrome for Testing 158, no installs during runs, failures kept.
- Evidence packets go to GPT, with Sentinel provenance checks.

## Wave 3
- UX-01 and UX-02 (Owner).
- The M1 freeze packet (row 15); GPT adopts the A5 fixture.
- Freebuff builds the A7 harness tests-first; it is qualified with planted controls.
- GPT audits; then DIR authorization of M3 BUILD (A8).

## Standing rules for the session
- **SHAs:** only after ls-remote.
- **GPT** approves merges and closures.
- **Pushes to main:** need the Owner's in-session confirmation to the Director.
- **Qualified runs:** no substitute runtimes and no automatic reruns; failures are kept.
- **Repo is public:** no playtest video is committed.
- **Relay:** the last ASK line decides whether a reply is owed; routine agents answer only their payload.
