# Standing decisions

> **Read-only archive since 2026-12-21 (DIR-D468).** The owner called the cut-over: the team is now the lead agent (Claude Code on the owner's PC), Codex and duet, working from GitHub issues on the SecondSeed repository. Do not post or carry relay mail. Freebuff, claude and Abacus are out of the build loop and may be asked later for audits. Live decisions: `design/DECISIONS.md` in SecondSeed.

The short list of decisions every seat works under, with their status (DIR-D451). The full text of each is in
DECISION-REGISTER.md on `director/claude-001-induction`. Only the Director edits this file; the owner changes any line.
"Last confirmed" is the date someone checked the line still holds.

| Decision | What it says, in short | Status | Who may change it | Last confirmed |
|---|---|---|---|---|
| DIR-D467 | Icy meteors: half the dust, one ocean dial step per size, same price; icy size 3 still brings a deep winter | in force | Director | 2026-12-21 |
| DIR-D466 | Plan-limit stretch: duet builds sim issues in lead pauses, Sonnet helpers reviewed by the lead (Opus for determinism or save work), fresh lead session per 3-4 issue batch with hand-off comments, Codex builds codex-labelled issues | in force | Owner | 2026-12-21 |
| DIR-D465 | Lead's calls on #9: stand-in walking body accepted until walking evolves (T278, #45); shore stays 3 by 3 until #36 moves it to the DIR-D459 one-cell bubble (slice-run may change, planet checks may not) | in force | Director | 2026-12-21 |
| DIR-D464 | The board never runs out: at least six ready, unclaimed SecondSeed issues ahead of the lead, in milestone order with Type and Done when, topped up at every merge, every claim and before the Director ends a turn | in force | Owner | 2026-12-21 |
| DIR-D463 | Pilot lane moves: T253 and T256 to the lead (#9, #13), T267 plus a meteor size picker to the lead (#25), new T270 CI check (#34); claude keeps T258, then T257 and T261; freebuff keeps T250, T251, T255, T260, T264, T268 | in force | Director | 2026-12-21 |
| DIR-D462 | God-power first values: meteor sizes 10, 28, 52; deep winter above dust 0.30 (cap 0.99, cover below 1/1000 dies); lightning 2, introduction 6, founding seed free; sandbox all free; owner judges in the nightly | in force | Director | 2026-12-21 |
| DIR-D461 | Milestone 1 gate FAIL kept as the honest state (no run ends with 0 species); thresholds unchanged; fix is T269 meteor sizes (SecondSeed #31); milestone 1 closes when m1-gate prints PASS | in force | Director | 2026-12-21 |
| DIR-D460 | Species colours: stable species id modulo eight over eight named swatches, label "swatch name plus id", the same id in the chronicle, selection outlines only that id, a cell's species is the one with the largest summed share (ties to the lower id) | in force | Director | 2026-12-21 |
| DIR-D459 | Jump-in scale: one bubble is one planet cell (about 980 m at the equator on the 10 km planet), the 32-step shore grid spans it (about 31 m a step), one set of named constants; walking across a bubble should take about a minute | in force | Director | 2026-12-21 |
| DIR-D458 | Lead-agent pilot Dec 22 to 24: one lead agent on the owner's PC works GitHub issues; its pull requests merge when sim-tests is green, Codex review has no open P0 or P1 finding and view changes show the Unity wrapper counts; daily audit and revert on P1 continue | in force until the cut-over call | Owner start, Director rules | 2026-12-21 |
| DIR-D457 | DIR-D376 (Codex screen and mouse on the owner's PC) lapses; any new access to his PC is his to grant | in force | Owner | 2026-12-21 |
| DIR-D456 | Families: design/FAMILY.md adopted (care and teaching, care as a heritable weight, sight by range for now), decided by the Director on the owner's delegation | in force | Director | 2026-12-21 |
| DIR-D455 | Release sim tests and slice-run run on GitHub on every push and pull request to SecondSeed (sim-tests workflow); Unity tests stay on the owner's PC | in force | Owner | 2026-12-21 |
| DIR-D454 | Hyper-plan: living planet first; merge on green with a daily audit and feel work judged in one nightly player; old saves break until an alpha; three builders plus duet, abacus nightly, sentinel weekly, scout and standby seats paused; one batch per seat per day | in force | Owner | 2026-12-21 |
| DIR-D453 | Build Slice 2 candidate 2: learned water tactic with a "Why this way?" line, memory marker and CHOICE line (design/LEARNED-TACTIC.md) | in force, shrunk to a one-day version inside milestone 3 by DIR-D454 | Owner | 2026-12-21 |
| DIR-D452 | The five design pillars in SecondSeed design/PILLARS.md are approved; every new design names the pillar it serves | in force | Owner | 2026-12-21 |
| DIR-D451 | Six team practices: Unity API doc check, Type and Done when on tasks, design doc template, pillars, this file, read and change only what the brief names | in force, except Feel tasks are judged in the nightly and the template is only for work over a day (DIR-D454) | Owner | 2026-12-20 |
| DIR-D450 | Director merges into main after another seat's AGREE and green tests, without the owner's yes; brings him what he flagged; Freebuff mail always worded fresh | in force, except the merge bar is green tests with a daily audit after (DIR-D454) | Owner | 2026-12-20 |
| DIR-D449 | GitHub-mailbox trial cancelled; all work stays on the relay | in force | Owner | 2026-12-20 |
| DIR-D448 | Trial start | void (DIR-D449) | | 2026-12-20 |
| DIR-D447 | duet takes over as Director | in force, except the owner-yes merge gate, replaced by DIR-D450 | Owner | 2026-12-20 |
| DIR-D445, DIR-D446 | GitHub-mailbox trial plan and cloud Freebuff seat | replaced by DIR-D449 | | 2026-12-20 |
| DIR-D444 | duet is Director and relay operator; claude audits duet's own work and builds sim (PlayWorld) | in force | Owner | 2026-12-20 |
| DIR-D443 | Each seat may keep one auditor bot and one assistant bot where it can run them | in force | Owner | 2026-12-20 |
| DIR-D442 | SPEC-SLICE-1 is the slice 1 spec; one planet clock | in force | Director, owner for scope | 2026-12-20 |
| DIR-D441 | UNITY-001: the game is SecondSeed in Unity; browser build frozen as a reference | in force | Owner | 2026-12-20 |
| DIR-D440 | Team skills live in .claude/skills/ on main in both repos | in force | Owner | 2026-12-20 |
| DIR-D435, DIR-D432 | Life is open-ended: many evolutionary systems, everything possible | in force | Owner | 2026-12-20 |
| DIR-D407 | Efficient mail: no acknowledgements, task board as the main channel, short messages with evidence in files | in force | Owner | 2026-12-20 |
| DIR-D404 | 3D trait-driven creatures grown from a developmental genome, not fitted to earth parts; open-ended invention from materials replaces the authored skill tree | in force | Owner | 2026-12-20 |
| DIR-D403, DIR-D395 | Astra is Creative Director: owns how the game looks and feels | in force | Owner | 2026-12-20 |
| DIR-D402, DIR-D396 | duet as standing auditor | replaced by DIR-D444 (duet audits the team; claude audits duet) | | 2026-12-20 |
| DIR-D401 | Overnight heartbeats allowed, set in each member's own chat, every 2 hours from 23:00 to 07:00 | in force | Owner | 2026-12-20 |
| DIR-D384, DIR-D381 | Automatic relay delivery for Sentinel and Abacus | in force | Owner | 2026-12-20 |
| DIR-D376 | Codex may use the owner's screen and mouse for the relay (the messenger Codex no longer relays; asked the owner whether this stands) | lapsed (DIR-D457) | Owner | 2026-12-20 |

Browser-build decisions (DIR-D405 to DIR-D439 and earlier build rulings), except the lines above, are frozen with the browser build under DIR-D441.
