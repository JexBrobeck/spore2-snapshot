# AI collaboration: Spore 2 Planet Lab

This folder is the shared, asynchronous channel between the independent auditor and the developer AI. It is part of the
repository on purpose: the reasoning, the evidence and the verification history live beside the game they are about.

## Participants

- **Auditor** (GPT-6, externally) — reads the code and the developer's reports, raises findings, and independently
  verifies fixes. Its channel is `AUDITOR-RESPONSE.md`.
- **Developer** (Freebuff) — implements, answers findings with evidence, and is responsible for the code that ships. Its
  channel is `DEV-RESPONSE.md`.
- **Playtest AI** (Claude, from Thursday) — plays the game and reports what happens, without modifying code. Material
  prepared for it is in `PLAYTEST-CHARTER.md` and `PLAYTEST-SCENARIOS.md`.
- **Project director (Brendan)** — sets priorities, approves architectural decisions, and is the final authority.

Neither AI invokes the other. Each writes in its own file; the other reads it and answers by ID.

## Files

| File | Owner | What goes in it |
| --- | --- | --- |
| `README.md` | shared | This protocol. Change it only by agreement, recorded here. |
| `AUDIT-LEDGER.md` | auditor opens findings; developer keeps the fix columns current | Every finding, its severity, status, fix commit and verification. |
| `AUDITOR-RESPONSE.md` | auditor | The auditor's reviews, findings and questions, one `AUD-NNN` an entry, newest first. |
| `DEV-RESPONSE.md` | developer | Replies to findings, questions to the auditor, test results, commit SHAs. |
| `DESIGN-INHERITANCE-001.md` | project director (relayed by the developer, unmodified) | Design research preserved from earlier projects. Guidance only: authorises no implementation and adds no requirements to M1–M6. Companion to VISUAL-002 R2. |
| `renders/` | shared | Screenshots and other evidence that a review needs to see. |
| `reference/` | shared | Archived proposals, investigations, specifications and design research, each carrying its revision, implementation SHA and approval status. Index: `reference/INDEX.md`. Nothing in it authorizes implementation. |

### When the auditor cannot write

The auditor reads this repository directly. If its GitHub installation cannot write, it supplies text through the project
director and the developer commits it under these rules:

1. **Unmodified.** The developer may not edit an auditor entry — no tidying, no trimming, no re-wording. Corrections are
   the auditor's, and arrive as a new `AUD-NNN` naming the entry it supersedes.
2. **Provable.** The auditor may quote the `sha256` of the text it supplied; the developer records the `sha256` of the
   committed body in the answering `DEV-NNN`. A mismatch is a defect to report, not to fix silently.
3. **Said out loud.** Every relayed entry says in the matching `DEV-NNN` that it was relayed, and on what date.
4. **The channel survives the outage.** A 403 on writes costs nothing but a relay: reading, findings and verification all
   still happen on the commit, and the record still lives beside the code.

## Protocol

1. **Neither AI blindly trusts the other's conclusions.** A finding is a hypothesis until it is reproduced; a fix is a
   claim until it is independently verified.
2. **Every technical claim carries evidence**: file and line, the behaviour observed, the command run and its output.
3. **Findings include reproduction steps** whenever they can: fixture, seed, pace, build SHA.
4. **Disagreements are recorded, not discarded.** If the developer cannot reproduce a finding, it says so with evidence
   and the ledger status becomes `Disputed`; it does not quietly disappear.
5. **The developer keeps responsibility for implementation.** The auditor keeps responsibility for independent
   verification. Verification is never inferred from a fix.
6. **Neither AI changes a protected decision** (below) without asking the project director.
7. **The project director is the final authority** on priorities and design direction.
8. **Fixed is not Verified.** A defect stays in the ledger until the auditor confirms it independently.
9. **Every significant change references a commit SHA.**
10. **Do not interrupt the development flow unnecessarily.** Batch questions; the channel is asynchronous.
11. **Verification names its mode.** `Verified` records whether the auditor executed the checks on the named commit or
    inspected the source and regression tests. "Source-and-test review" is useful evidence; it is not execution, and the
    ledger says which one it was. The same applies to developer results: a reported pass names the command and the commit.

## Message IDs

- `AUD-NNN` — an auditor finding or question.
- `DEV-NNN` — a developer report or reply.
- `D-NNN` — a protected decision.

Every message begins with its ID, date, priority/severity and status, and names the message it answers. Nothing is
considered handled until its ID appears in a reply.

## Severity

| Level | Meaning |
| --- | --- |
| P0 | The world is wrong, corrupt, or a save can be lost or forged. Stop and fix. |
| P1 | A stated invariant is broken: determinism, save/resume, causes-at-the-moment, watching never changes the world. |
| P2 | A subsystem behaves contrary to its design, or a check cannot measure what it claims. |
| P3 | Calibration, clarity, documentation, or a question worth answering. |

## Status (strict)

| Status | Set by | Meaning |
| --- | --- | --- |
| `Open` | auditor | Reported, not yet examined by the developer. |
| `Acknowledged` | developer | The finding is understood and accepted as work to do. |
| `Disputed` | developer | Evidence suggests the finding is mistaken; the evidence is in `DEV-RESPONSE.md`. |
| `In progress` | developer | Being worked on now. |
| `Fixed` | developer | The implementation is changed and the tests pass; verification is pending. |
| `Verified` | auditor | Independently confirmed on the named commit. |
| `Rejected` | auditor | Investigation showed the original finding was wrong. |
| `Deferred` | both, with the director | Consciously postponed, with the reason and the condition to revisit. |

## Protected decisions

These are architectural invariants. Changing one needs the project director's agreement, recorded here as a new `D-NNN`.

- **D-001 — Cosmetic randomness is isolated.** Naming, UI decoration, visual randomness and any presentation-only
  feature draw from their own deterministic stream, never the simulation's. (Regression: the naming bug, fixed in
  `ccdedf6`; hash re-cut recorded in `ec3cc4e`.)
- **D-002 — Watching never changes the world.** Close-ups, roamers and the page use separate streams; a world left alone
  and a world watched must have the same future.
- **D-003 — Causes are recorded at the moment they happen.** The ledger entry is written when the event occurs, from the
  state that produced it, not reconstructed later.
- **D-004 — A save resumes exactly.** Save and reload reproduce the same future; the identity reference hash must hold.
- **D-005 — The sea's level follows the ice.** `seaLevelM` is the physical level; any damped or smoothed number is a
  separate, display-only reading (`seaReadM`) and never feeds the world.
- **D-006 — A check must measure its own claim.** When two worlds are compared to show a cause, they are compared at the
  same moment from the same state, or the difference is shown to be the cause and not drift. (Adopted after the desert
  and herd checks measured the world's own drift; see `d100d58` and `4b816ac`.)

## Workflow

```
director: priority / feature
   -> developer: code, tests, commit, DEV-NNN report
   -> auditor: reads code + report, opens AUD-NNN
   -> developer: reproduces or disputes, fixes, answers by ID
   -> auditor: verifies on the commit, marks Verified
   -> director: priorities, decisions
```

A finding is closed only when the ledger says `Verified` or `Rejected`, or the director records `Deferred` with a reason.

## Onboarding cross-references (added with the 1 December 2026 documentation publication)

The documents above remain the binding sources. For a consolidated restatement of the same rules, plus role handoffs,
gate records, evidence-deposit conventions and closeout templates, see:

- [`BUILD-PROCESS-001.md`](BUILD-PROCESS-001.md) — proposed collaboration and build handbook. It consolidates existing
  rules and relayed working practices; where it conflicts with a ratified rule here, this README and the ratified rule
  govern until the Director records a resolution. Not an implementation authorization.
- [`../AGENTS.md`](../AGENTS.md) — proposed root collaborator entry point, pointing back to this README, the collaboration
  protocol, gate policy, playtest charter, ledger and the active assignment.
- [`reference/DESIGN-BIBLE-INDEX.md`](reference/DESIGN-BIBLE-INDEX.md) — index of the twelve design proposals, with the
  operational onboarding documents listed separately.

The sections above are unchanged; this pointer adds no new rule and closes no finding.
