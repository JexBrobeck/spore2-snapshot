# Director plan — next steps after the M1 freeze (2026-12-13)

**Where we are.** M1 is frozen and deployed at `21abb50` (DIR-D400). `next/build-2` is at `72ef176` and carries:
- the UX-01 fixes F2, F3, F5, F6 and F7;
- W8 F3 and F4, and W9;
- DESIGN-001 decisions 2, 3 and 5;
- UX01B-F1 and NB2-DOCK-ARIA.

The team is in a developer round, with Duet as temporary auditor (DIR-D396, DIR-D399). The Owner does not want an outside tester until the game is polished (DIR-D398).

**Goal for the next two weeks:** ship **Build 2**, a stable, polished build the Owner is proud to play. Then start **M3 First People**, the first tribal step, on a clean base.

---

## Track A — Build 2 release (critical path)

| Step | What | Who | Gate |
|---|---|---|---|
| A1 | Merge the audited branches in Duet's order: Freebuff F11/F14/F16; Astra d1 after D1-BOOT-F1 and the scan-done flag; Freebuff's pick order with Astra's d4 (C2); field-dock after its unexplained touch is settled | Freebuff integrates; Duet audits each | Duet verdict per merge |
| A2 | Freebuff F22–F24, the aria probe (NB2-ARIA-F1) and M1-L02 (no world created by browsing) | Freebuff | Duet |
| A3 | Astra's DESIGN-002 parts 1–3: first-action hints, readable Close-up and Cells, desktop reading order | Astra | Duet |
| A4 | Phone deep-time speed with byte-identical results (part 6) | Freebuff | Duet; reference hashes unchanged |
| A5 | **Freeze candidate:** a full qualified tier on Linux plus Abacus on Windows, with every failure dispositioned (knockouts are the known baseline) | Director, Abacus | Duet approves the candidate |
| A6 | Owner iPhone session on the candidate, following the walkthrough in DESIGN-002 | Owner | No open P1; P2s listed |
| A7 | Owner's in-session OK, push to main, 12a deployed identity | Owner, Director, Abacus | Owner only |

**The Build 2 quality bar** (what "polished" means here, from DESIGN-002):
- No false saved-world warning on a fresh visit.
- At least 40% of the map reachable in landscape with a tray open.
- The first hints name only controls the player can see.
- Close-up and Cells keep the action strip clear.
- Why? never claims a cause it doesn't have.
- No tool stays armed while the player is reading.
- Deep time runs noticeably faster on the iPhone.

## Track B — M3 First People preparation (no product code yet)

SPEC-M3-FIRST-PEOPLE-001 r4, §10, sets the order:

| Prerequisite | Status | Next |
|---|---|---|
| M1 pin | **Done** (`21abb50`) | — |
| SETTLE conservation | Not landed. DIR-D367 says reconcile M3 with the production settlement model | Freebuff part 7: a read-only conservation probe and report |
| EXEC-PARITY | **Qualified**: 40/40 at `3a3e30f` (DIR-D374) | Recheck on the Build 2 pin in its tier |
| Persistent-agent identity and resource contracts | GPT has drafted the identity contract r1 (Phase 0b); M3 §5.1 defines the subject identity | GPT r2 after the harness. Codex Phase 0(a) measurements give the resource side |
| Fixture inventory (§7) | Part 1 done by Duet: mature is the candidate on the healers chain | **Part 2 qualified rate run on Linux** once Abacus's planted controls pass (CLAUDE-R401) |
| Acceptance harness, tests first | GPT building S3-A01 to A11 with negative controls | Duet audits; Director runs it qualified |
| Director authorization of the M3 build | — | After all of the above; a DIR record and the Owner informed |

**M3 build split (planned now, authorized later):**
- **Freebuff:** town view wiring, the card and the skill view (§5.3–5.4).
- **Astra:** the town look from her M3-TOWN-STUDY, the card and skill-view design, and the question surface layout (§6).
- **Codex:** identity, purity and ceilings (§5.1, §8).
- **GPT-6.2:** the question surface's read-only subject adapter, with the omniscience control (S3-A07). This is the "the AI is the communication" piece.
- **Duet:** audit.
- **Abacus and Sentinel:** verification.

## Track C — PERSIST-001 and the brain line (research only)

- Codex Phase 0(a): its measurement protocol gets audited by Duet, then the measurements are run (16/32/64/128 animals, watched and unwatched).
- GPT Phase 0(b) r2, the identity and authority contract, after the M3 harness.
- COGNITION: Astra's note (COGNITION-NOTE-001) feeds the R2a/R2b test designs. No production change without its gate.

## Track D — team and process

| Item | Action | When |
|---|---|---|
| Heartbeats | GPT (R84) and Duet (R40) can schedule themselves. The Owner decides whether to authorize: a GPT/Codex heartbeat, an Astra heartbeat and a Duet routine, every 2 h overnight, each stopping when there is no open work. The first run is a push-access test | Owner's call |
| OpenRouter top-up | $10 on Friday. Then switch on Sage, Clerk and Spark (LOCAL-AGENTS-ONBOARDING.md) | Friday |
| Auditor | Keep Duet as auditor after GPT's usage returns. GPT becomes the second reviewer for M3 decisions. This needs the Owner's confirmation | Proposal |
| Roster | Update ROSTER.md: Duet auditor, the developer round, heartbeats if adopted | Today |
| Packet hygiene | Drop "carry on after reset" from packets unless the member has a heartbeat. Give each manual member one large packet before bed | Now |
| Mail economy | Withdrawn messages no longer show in the console (courier fix 9a99263). Bundle replies to one message per member per round | Now |

## Risks

1. **Merge collisions in `frame.js`.** Astra and Freebuff both touch it. *Mitigation:* Freebuff integrates in Duet's order, rebasing each branch on the current head.
2. **Astra's usage.** *Mitigation:* parts are ordered by value and checkpointed.
3. **Windows and Linux disagreeing.** The v_b47 failure looked intermittent. *Mitigation:* every candidate runs on both hosts.
4. **The phone is untested by machines.** *Mitigation:* the Owner's walkthrough is a Build 2 gate (A6), and his video stays private.
5. **Scope creep into M3.** *Mitigation:* no M3 product code until Track B is complete and a DIR record authorizes it.
