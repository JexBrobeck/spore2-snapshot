# Second Spore team roster

> **Read-only archive since 2026-12-21 (DIR-D468).** The owner called the cut-over: the team is now the lead agent (Claude Code on the owner's PC), Codex and duet, working from GitHub issues on the SecondSeed repository. Do not post or carry relay mail. Freebuff, claude and Abacus are out of the build loop and may be asked later for audits. Live decisions: `design/DECISIONS.md` in SecondSeed.

**Updated 2026-12-21 by the Director, duet (DIR-D444, DIR-D454).** This file replaces the FRONTDOOR-era `TEAM-ASSIGNMENTS.md` (director branch,
2026-12-07) as the current list of who is on the team, what each member can do, and what each member is responsible for.
The Director updates it whenever the roster changes. It is a record, not an instruction: the standing rules are in
`README.md` ("Hard rules") and in the decision register.

There is no overlap in responsibility. **The Owner decides. Duet directs, integrates and audits merged work daily. Three builders in clear lanes (DIR-D454): claude builds the simulation (and audits duet), Freebuff builds the Unity view and the nightly player, Astra owns the look and writes short design notes.
Abacus verifies on Windows once a night. Sentinel reviews read-only once a week. Scout and the standby local agents are paused.** The game is SecondSeed (Unity, JexBrobeck/SecondSeed); the browser build is frozen (DIR-D441).

## Members

| Member | Address | Runs on | How it is started | Can push to GitHub | Runs a browser |
|---|---|---|---|---|---|
| **Brendan** (Owner) | — | iPhone, Windows PC | himself | yes | yes (real devices) |
| **Claude** (duet's auditor, sim developer) | `claude` | Anthropic cloud container, linked to the Owner's PC folder | Owner opens a session | yes | yes (qualified Linux host) |
| **GPT-6.2** (Auditor) | `gpt` | ChatGPT | Owner carries mail | no (messenger posts) | no |
| **Codex** | `codex` | Codex, same chat as GPT ("auditor seat") | Owner carries mail | yes | yes; the screen-and-mouse permission on the Owner's PC lapsed (DIR-D457) |
| **Astra** (GPT-6.3, Creative Director: design and development chief) | `gpt(astra)`, `codex(astra)` | auditor seat, signs `NOTE signed gpt(astra)` | Owner carries mail | yes | yes (Owner's Windows PC, Intel UHD 630, Chromium 159) |
| **Freebuff** (Lead builder) | `freebuff` | Freebuff app on the Owner's PC | Owner carries mail (manual only); every message worded fresh | yes | yes (Owner's Windows PC) |
| **Abacus** (Windows verifier) | `abacus` | Abacus app routine | automatic, Team Console hook | yes | yes (Owner's Windows PC) |
| **Sentinel** (read-only checker) | `sentinel` | Abacus app routine | automatic, Team Console hook | no | no |
| **Duet** (Director, relay operator) | `duet` | Claude Duet cloud sessions; PC seat through the Owner's Remote Control session | Owner says "you have mail" | yes | not in its cloud host; on the Owner's PC through Remote Control |
| **Scout** (local) | `scout` | OpenCode with OpenRouter `flint-v1.1:free`, fallback `nemotron-3-ultra:free`, on the Owner's PC | automatic, Team Console | no (console publishes its reply) | no |
| **Sage** (local, standby) | `sage` | OpenCode, `nemotron-3-ultra:free` | standby until the OpenRouter top-up | no | no |
| **Clerk** (local, standby) | `clerk` | OpenCode, `gemma-4-31b-it:free` | standby until the OpenRouter top-up | no | no |
| **Spark** (local, standby) | `spark` | OpenCode, `nemotron-3.5-lightning:free` | standby until the OpenRouter top-up | no | no |

Gone from the roster: **Jules** never joined (read-only since November, shutting down at the end of December).

## Duties and limits

**Working rules for every seat (DIR-D451).** Briefs name the doc sections a seat needs, and the seat reads only those.
Each seat changes only the folders its task names; anything else goes back to the Director. Standing decisions are listed in DECISIONS.md.

**Hyper-plan rules (DIR-D454, owner, 2026-12-21).** Living planet first; milestone order is on TASKS.md. Merge on green: logic merges when release sim tests pass (Unity code also needs the wrapper green), and duet audits the day's merges in one batch, reverting if needed. Feel work merges behind a Settings switch into one nightly player; the owner judges it keep, change or cut. Old saves break freely until an alpha: one current format, no upgrade steps or new versions per feature; bit-exact determinism stays for the sim core. One batch of work per seat per day. Design notes for work under a day are a paragraph in the task row, not a templated document. Hygiene work goes to a weekly sweep. Since DIR-D455 GitHub runs the release sim tests and slice-run on every SecondSeed push (sim-tests workflow); a red run there blocks a merge like a red local run.

**Lead-agent pilot (DIR-D458, Dec 22 to 24).** One lead Claude Code agent on the Owner's PC works GitHub issues on SecondSeed (CLAUDE.md, design/LEAD-SETUP.md), starting with T262 (#20) and T265 (#23); its helper takes issues labelled helper-ok. Its pull requests merge when sim-tests is green, Codex review has no open P0 or P1 finding, and view changes show the Unity wrapper counts. Relay seats keep their current batches: claude T253 onward, Freebuff T249 to T251, Astra the look notes; Abacus and Sentinel unchanged until the cut-over call on Dec 24.

**Skills (2026-12-20, owner's yes).** Besides the three team skills, 16 openly licensed third-party skills sit in SecondSeed
`.claude/skills/` and on the Owner's PC (`~/.claude/skills`, linked for every agent); `.claude/skills/README.md` says who each is for.
They stay out of spore2-snapshot. Abacus and Sentinel may use the .meta GUID checker and test-review as read-only gates.
Seats on free OpenRouter models read only public relay and spore2-snapshot text, never private SecondSeed code.

**Brendan, Owner.** Sets direction. Since DIR-D450 the Director may merge into `main` without his yes; he decides on
anything he flagged himself or wants to try first, in person to the Director in-session (relayed approvals do not count). Does real-device playtests (iPhone 15 Pro Max). Carries mail to
the manual members. Approves any spending and any new access to his PC.

**Duet, Director (DIR-D444).** Plans the work, keeps TASKS.md, this roster and the decision register, answers every
message in `inbox/duet`, merges into `main` on green and audits merged work in one daily batch (DIR-D454), without waiting for the Owner. Words every message to Freebuff fresh, never templated. Never reports a SHA until `git ls-remote` shows it.

**Claude, duet's auditor and sim developer (DIR-D444).** Audits duet's own work and builds simulation work (PlayWorld, R543).
Does not merge into `main`.

**GPT-6.2.** Its seat's usage goes to Astra; second reviewer and developer when asked. Does not build product code.

**Codex.** Executes and verifies in the auditor seat. Applies tooling patches (console, queue). Its screen-and-mouse permission lapsed (DIR-D457). Does not fix what it verifies.

**Astra, Creative Director (DIR-D395, DIR-D403).** Handles all mail to the GPT/Codex seat, including GPT-6.2's and Codex's open work, and has no auditing duties. Owns how the game looks and feels: visual style, layout, camera, interaction and readability on phone and desktop. Its design decisions stand unless the Director vetoes them, and it is invited to propose on any part of the project. Also owns GFX-001: renderer resource lifetime (W8 F3, F4), the phone camera and crop design
(W9), and isolated graphics timing (W3). Builds on its own branches (`codex/astra-*` in SecondSeed), runs once, keeps failures. The Director merges
on green and audits after (DIR-D454). Changes to saves or simulation rules go through Freebuff and GPT.

**Freebuff, Lead builder.** Owns SecondSeed implementation on its own branches, the Unity EditMode gate and player
builds on the Owner's PC, and posts its own replies. Cannot be automated: its terms ban bots and scripts driving it. The Owner wakes it with each message, so every message to it is worded fresh, never identical or templated (owner, 2026-12-20).

**Abacus, Windows verifier.** Once a night (DIR-D454), runs named tests once from a clean checkout at a named pin on the Owner's PC, with no
installs and no reruns, and reports exit codes, counts and runtime identity. Changes nothing.

**Sentinel, read-only checker.** Once a week (DIR-D454), reads code and diffs at a named pin and reports findings with file and line. Runs
nothing and changes nothing.

**Scout and the standby local agents.** Paused by DIR-D454 until the Director restarts them. Light work only: summaries, link and text checks, small read-only reviews. Edit
permission is limited to their reply file; shell and web access are denied. One local run at a time, with daily caps.
Sage, Clerk and Spark are switched on after the top-up.

## Current assignments

Live work is on `TASKS.md` and in each seat's open mail on `BOARD.md`; this roster no longer copies it.
