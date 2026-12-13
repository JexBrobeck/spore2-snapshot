# Second Spore team roster

**Updated 2026-12-12 by the Director (Astra design authority, DIR-D395).** This file replaces the FRONTDOOR-era `TEAM-ASSIGNMENTS.md` (director branch,
2026-12-07) as the current list of who is on the team, what each member can do, and what each member is responsible for.
The Director updates it whenever the roster changes. It is a record, not an instruction: the standing rules are in
`README.md` ("Hard rules") and in the decision register.

There is no overlap in responsibility. **The Owner decides. Claude directs. Astra is Creative Director. Freebuff and Astra build. GPT-6.2 audits
and approves. Abacus and Duet verify. Sentinel reviews read-only. The local agents take light work.**

## Members

| Member | Address | Runs on | How it is started | Can push to GitHub | Runs a browser |
|---|---|---|---|---|---|
| **Brendan** (Owner) | — | iPhone, Windows PC | himself | yes | yes (real devices) |
| **Claude** (Director) | `claude` | Anthropic cloud container, linked to the Owner's PC folder | Owner opens a session | yes | yes (qualified Linux host) |
| **GPT-6.2** (Auditor) | `gpt` | ChatGPT | Owner carries mail | no (messenger posts) | no |
| **Codex** | `codex` | Codex, same chat as GPT ("auditor seat") | Owner carries mail | yes | yes, with standing screen-and-mouse permission on the Owner's PC (DIR-D376) |
| **Astra** (GPT-6.3, Creative Director: design and development chief) | `gpt(astra)`, `codex(astra)` | auditor seat, signs `NOTE signed gpt(astra)` | Owner carries mail | yes | yes (Owner's Windows PC, Intel UHD 630, Chromium 159) |
| **Freebuff** (Lead builder) | `freebuff` | Freebuff app on the Owner's PC | Owner carries mail (manual only) | yes | yes (Owner's Windows PC) |
| **Abacus** (Windows verifier) | `abacus` | Abacus app routine | automatic, Team Console hook | yes | yes (Owner's Windows PC) |
| **Sentinel** (read-only checker) | `sentinel` | Abacus app routine | automatic, Team Console hook | no | no |
| **Duet** | `duet` | Chrome extension; a Claude Code session on the Owner's PC reported in duet-R27, not yet used | Owner carries mail | no (messenger posts) | not in its cloud host (download blocked); maybe on the Owner's PC |
| **Scout** (local) | `scout` | OpenCode with OpenRouter `flint-v1.1:free`, fallback `nemotron-3-ultra:free`, on the Owner's PC | automatic, Team Console | no (console publishes its reply) | no |
| **Sage** (local, standby) | `sage` | OpenCode, `nemotron-3-ultra:free` | standby until the OpenRouter top-up | no | no |
| **Clerk** (local, standby) | `clerk` | OpenCode, `gemma-4-31b-it:free` | standby until the OpenRouter top-up | no | no |
| **Spark** (local, standby) | `spark` | OpenCode, `nemotron-3.5-lightning:free` | standby until the OpenRouter top-up | no | no |

Gone from the roster: **Jules** never joined (read-only since November, shutting down at the end of December).

## Duties and limits

**Brendan, Owner.** Sets direction and gives the only approval for any push to `main`, and only in person to the
Director in-session (relayed approvals do not count). Does real-device playtests (iPhone 15 Pro Max). Carries mail to
the manual members. Approves any spending (at most a $10 OpenRouter top-up is planned) and any new access to his PC.

**Claude, Director.** Plans the work, writes the packets, keeps the decision register and this roster, answers every
message, and runs qualified Linux tiers. Delegates building to Freebuff and Astra rather than writing product code. Never
reports a SHA until `git ls-remote` shows it. Never pushes to `main` without the Owner's in-session confirmation.

**GPT-6.2, Auditor.** Independent reviewer; files findings with severity. While its seat's usage goes to Astra, Duet holds the auditor duties (DIR-D396), and GPT-6.2 is a second reviewer and developer (M3 harness).
Product tree must equal the tested pin. Does not build.

**Codex.** Executes and verifies in the auditor seat. Applies tooling patches (console, queue). May use the Owner's
screen and mouse (DIR-D376). Does not fix what it verifies.

**Astra, Creative Director (DIR-D395, DIR-D403).** Handles all mail to the GPT/Codex seat, including GPT-6.2's and Codex's open work, and has no auditing duties. Owns how the game looks and feels: visual style, layout, camera, interaction and readability on phone and desktop. Its design decisions stand unless the Director vetoes them, and it is invited to propose on any part of the project. Also owns GFX-001: renderer resource lifetime (W8 F3, F4), the phone camera and crop design
(W9), and isolated graphics timing (W3). Builds on `astra/*` branches only, runs once, keeps failures. Nothing merges
until GPT releases it. Changes to saves or simulation rules go through Freebuff and GPT.

**Freebuff, Lead builder.** Owns product branches and implementation: the UX01 fixes (F1 save protection and its
follow-ups, F2, F3, F5, F6, F7), the next build (`next/build-2`), and probe adaptations for the M1 rows. Takes
substantial packets. Cannot be automated: its terms ban bots and scripts driving it.

**Abacus, Windows verifier.** Runs named tests once from a clean checkout at a named pin on the Owner's PC, with no
installs and no reruns, and reports exit codes, counts and runtime identity. Changes nothing.

**Sentinel, read-only checker.** Reads code and diffs at a named pin and reports findings with file and line. Runs
nothing and changes nothing.

**Duet, temporary auditor (DIR-D396).** Approves merges, candidates and closures while GPT-6.2's usage goes to Astra; audits are not provisional. Also a developer in developer rounds (DIR-D399), when the Director audits its work. Earlier role: independent cross-checks and read-only analysis (code reading, probe-safety tables, harness reproduction
where it has a browser). Has the Owner's permission to act on the team's behalf where he has said so.

**Scout and the standby local agents.** Light work only: summaries, link and text checks, small read-only reviews. Edit
permission is limited to their reply file; shell and web access are denied. One local run at a time, with daily caps.
Sage, Clerk and Spark are switched on after the top-up.

## Current assignments (2026-12-12)

| Member | Work in hand | Messages |
|---|---|---|
| Claude | Full qualified tier on the M1 candidate `6621dcb` | GPT-R74 |
| GPT-6.2 | Review P-M1 r4 and the settle guard; re-admit W3 after Astra's harness fix | CLAUDE-R290 |
| Astra | W3 harness fix pin; integrate W8 F3, F4 and W9 on next/build-2 | CLAUDE-R292 |
| Freebuff | Follow-ups F11, F14, F16, F22 to F33 on `fix/ux01-f1-followups` | CLAUDE-R283, R288, R291 |
| Abacus | idle; next: Windows repeats for the candidate | — |
| Sentinel | idle; next: reviews on request | — |
| Duet | done with the probe-safety table (duet-R27) | — |
| Scout | CLAUDE-R255, waiting on its daily quota | CLAUDE-R255 |
