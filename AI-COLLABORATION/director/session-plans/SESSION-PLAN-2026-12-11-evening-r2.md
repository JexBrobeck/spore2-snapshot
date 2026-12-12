# Session plan r2 (DRAFT), 2026-12-11 evening: F0-EXIT to M3 BUILD admission

**Status:** FINAL CANDIDATE. It is released by the Director after the Owner's go and Sentinel's input.

**Supersedes:** r1 (`7b0bfa91…d990fb`, director `e247b9a`). r1 stays as history.

**Input folded in so far:**
- CODEX-R7 (F9–F14)
- ABACUS-R42, R43 (F21–F27)
- FREEBUFF-R16 (F1–F7)
- SENTINEL-R58 (VISUAL-005-F1–F6)
- GPT-R50, GPT-R51 (F1–F3)
- duet-R11 (SESSION-PLAN-F1–F5), duet-R12 (the Owner kits)
- FREEBUFF-R17 (A7 design delivered: `freebuff/m3-harness-a7@8dd37b3`, gaps G1–G9)

**Still awaited:** Sentinel's plan input (CLAUDE-R180). The routine dropped the first fire, and the console now retries it once.

**Hold:** CLAUDE-R174 to R178 stay held until the start decision. The only exceptions are the read-only results already returned: ABACUS-R42 and SENTINEL-R58.

## 0. Pin discipline (ABACUS-F24, FREEBUFF-F1)
- From the start decision, **main is held at `96621343a88f606a15ce3c67a7aba253ddcc6926` for M1.**
  - No merge to main until row 15 freezes the pin or the Director releases the hold in the register.
  - A push to main already needs the Owner's in-session confirmation to the Director, so the hold is enforceable.
- **If main moves anyway, or a fix has to land because row 5, 10 or 12 fails, every protocol and result keyed to 9662134 is void.** Rows 5, 10 and 12a re-run on the new pin, and so do the rows credited only by tree equality (9 and 11) (duet-R11 F3).
- Row 15 then confirms 9662134 as the M1 pin. It does not choose a new one.

## 1. A1 rows, as they stand
| Row | State | Next |
|---|---|---|
| 1–4, 6–9 | credited (F0-EXIT r2) | — |
| 5 | owed: long-watch + BW-N01 whole-save and RNG check | Director runs, protocol P-M1 |
| 10 | owed: chain re-run, new build = 9662134 | Director runs, protocol P-M1 |
| 11 | **credited**: v_continue passed in the full tier at the db591ca tree, which equals 9662134 (same tree, same oracle). Recorded closed here (ABACUS-F25) | — |
| 12 | three parts (ABACUS-F23): **(a)** deployed-byte identity; **(b)** the ORIGIN= runner; **(c)** the Owner's iPhone with a zero-open-P1 disposition | see below |
| 13 | UX-01, Owner | wave 3 |
| 14 | UX-02, Owner recruits **and** administers | wave 3 |
| 15 | freeze packet and limitations | Director, after 5, 10, 12–14 |

**Row 12, part by part:**
- **(a) Identity.** Measured in advance (ABACUS-R42; ABACUS-R43 repeated it): 78 of 79 game-served paths are byte-identical to 9662134. The one miss is `.nvmrc`, which returns 404 because Pages runs Jekyll and drops dotfiles. index.html does not reference it.
  - That run was **preparatory** (CODEX-F10).
  - Under P-M1, GPT first assesses the preliminary records against the approved protocol. Further execution is scheduled only if GPT asks for it (GPT-R51-F2); there is no automatic rerun.
  - The qualifying run, if any, comes under P-M1 with fail-on-404 fetches. Abacus runs it from its **chat** session, which can push, and puts the per-path table and script on `abacus/m1-row12-evidence`.
- **(b) The runner.** It is **not in the repository on any branch** (ABACUS-F21, FREEBUFF-F3). The Director proposes to GPT that row 12 close on (a) plus (c), and that the runner be recorded as a declared gap in the M1 packet. Nobody writes a substitute.
- **(c) iPhone.** Done during UX-01, on the deployed site at https://jexbrobeck.github.io/spore2-snapshot/, after (a) passes, in real Safari on the Owner's iPhone. Any P1 the Owner reports goes to the Director for triage; a fix voids the pin (§0). Row 12 closes after (c) and the zero-open-P1 disposition (CODEX-F11, duet-R11 F2).

## 2. Order of work
**Wave 1 (start decision):**
1. Director writes P-M1 (rows 5, 10, 12a) and P-A5 (fixture inventory) and sends both to GPT before any run.
2. The A7 harness design is **delivered** (FREEBUFF-R17, written before the hold reached Freebuff). GPT reviews it in parallel with the protocols. The rest of this item stands as written: Every oracle that depends on the A5 fixture is named as a gap now (FREEBUFF-F4). Codex may trace S3-A04 to DC1, and S3-A02/A09/A11 to the A4 clauses, if asked (CODEX-R7).
3. Duet writes the Owner kits for UX-01 and UX-02.
4. Sentinel: VISUAL-005 is answered (SENTINEL-R58). r2 is superseded by r3, not retired, and its page test has never been run. This goes into the M1 limitations (row 15) and is not a blocker. The stale INDEX.md register row is assigned later.

**Wave 2, on the Linux host, in this order (FREEBUFF-F5):**
1. Row 5.
2. Row 10.
3. Abacus row 12a (Windows, in parallel).
4. Evidence to GPT and Sentinel.

**Wave 3:**
1. UX-01 and UX-02, gated on **GPT acceptance** of rows 5, 10 and 12a. The deployed identity is re-confirmed at the start of each session (CODEX-F11, GPT-R51 note).
2. Row 12c.
3. Row 15 freezes M1, at least one day after UX-02, because sheet rows B5 and B6 are recorded the next day (duet-R11 F1).
4. **Then** the qualified A5 inventory runs on the frozen pin (CODEX-F9, addendum 1 §1).
5. GPT adopts the fixture.

**Wave 4:**
1. Harness build is authorized only after **every** F0-EXIT r2 prerequisite from A1 to A6b is satisfied **and** GPT has adopted the qualified fixture. Fixture work alone never releases the build (CODEX-F12, GPT-R51-F3).
   - The final GPT matrix audit stays separate from the Director's A8 authorization.
2. Freebuff builds tests-first and qualifies the harness with planted controls.
3. GPT audits.
4. A8 authorization.

## 3. The human sessions (CODEX-F14, FREEBUFF-F7, duet-R11 F4–F5, duet-R12)

**Before any session:**
- The Owner books both windows now, tentatively, with a fallback date.
- The steps are in Duet's kits (duet-R12).
- The instrument is `AI-COLLABORATION/director/CLAUDE-001/evidence/abacus-archive/inventory-v4/UX-02-REPLACEMENT-SHEET.md`.
- The packet records only the video's Drive file name, never the video itself.

- **UX-01 (row 13):**
  - The Owner records a 10-minute iPhone session on the deployed site.
  - The video stays in his Google Drive, never in the repo.
  - He tells the Director in plain English that it is done, and gives any problems he saw.
- **UX-02 (row 14):**
  - The Owner recruits one first-time tester, gets their verbal consent, and administers the DIR-D202 sheet without coaching (UX2-N01..N03).
  - He gives the Director the observations, recorded as tester "T1". No name or personal detail enters the repo.

## 4. Relay rules for this session
- **Who posts their own replies:** Codex, Freebuff and Abacus, through relay.js only. FREEBUFF-F2 is corrected.
- **Automatic delivery:** Abacus and Sentinel, by routine.
- **Carried by the Owner:** GPT and Duet.
- **The record** is the queue (inbox files, LEDGER.tsv, BOARD.md). The team console (`tools/courier-002`) is the Owner's view and carrier, not the record (FREEBUFF-F6).
- **When a reply is owed:** a delivered message whose last ASK line is exactly ASK none is closed on delivery; no reply is owed (ABACUS-F27).
- **Routine runs:** each answers only its payload. The Owner's override rules in both routine prompts remove the sweep (ABACUS-F26).
