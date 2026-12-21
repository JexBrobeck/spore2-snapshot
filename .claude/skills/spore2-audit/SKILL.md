---
name: spore2-audit
description: Use when auditing or reviewing a Spore 2 or SecondSeed branch, pin or report sent to you as REVIEW, or deciding whether team work is ready to merge.
---

# Spore 2 audit

Any seat may be asked to audit. The rule is cross-seat: nobody audits their own work. duet audits the team's work; duet's own work goes to claude (DIR-D444). An audit ends in one verdict: AGREE, AGREE with conditions, or DISAGREE, posted as a STRATA-002 reply (see the strata-relay-mail skill for format and posting).

## 1. Pin what you audit
- Full fetch first: `git fetch -q --prune origin "+refs/heads/*:refs/remotes/origin/*"`.
- Resolve the branch or short SHA to the full 40-character SHA and audit that exact commit. Name it and its repository in the verdict.
- Note the base. SecondSeed work should sit on current SecondSeed `main`; if it sits on an old base, say so and trial-merge into current `main` to find conflicts.

## 2. Run what can run where you are
- SecondSeed: run the release sim tests (`cd dotnet/SecondSeed.Sim.Tests && dotnet test`) at the pin and report pass/fail counts. Unity EditMode tests, player builds, frame times and visual checks run only on the owner's PC (`scripts/unity-test.ps1 -Ref <sha>` on a committed ref); route them to the PC seat (freebuff, or the owner's PC Claude Code session) and never report an unrun check as passing.
- When a result differs between machines, rerun on the same code before calling it a bug; a pass here plus a fail there is a setup question first.
- Browser build (frozen under UNITY-001): only if explicitly asked, using its node suites; page runs need a browser this cloud host does not have.

## 3. Read against the spec
- Read the diff in full and the spec or design of record it implements (SPEC-SLICE-1, design/*.md, DIR decisions).
- Check claims in the report against files: numbers, hashes, counts. Trace each figure you cite.
- For simulation and save changes: old saves must load as before; flag any change to sim behaviour or save format as needing the Director's and the owner's decision.
- Performance: compare against the stated PC budget (RX 550 at 1080p, p95 under 16.7 ms) and say what was traded away.
- New Unity or URP API (DIR-D451): when the diff calls a Unity, URP or Input System API that is not already used in the repo, the author names the Unity 6000.7 (URP 17.7) doc page that shows it exists and behaves as used; check that page. Unity 6.7 is newer than most models know well, so a confident but wrong API call is our likeliest bug. Add any API that turned out different from what was expected to SecondSeed `design/reference/UNITY-6000.7.md`.
- Design docs (DIR-D451): a new `design/` doc follows `design/TEMPLATE.md` and names the pillar it serves from `design/PILLARS.md` once that is approved; flag tuning knobs with no safe range.
- Scope (DIR-D451): the branch changes only the folders its task names; anything outside goes back to the Director.

## 4. Findings
- Until an alpha, old saves may break: do not ask for upgrade steps or new save versions (DIR-D454); bit-exact determinism of the sim core still matters.
- Id each finding <ITEM>-F<n>, with a severity: P1 blocks merge (or calls for a revert after a merge on green), P2 must fix before the next step, P3 can wait.
- Each finding cites file:line and says what is wrong and what would fix it, in one or two lines.
- When reviewing another reviewer's findings, AGREE, DISAGREE or CORRECT each one by id, with the reason.

## 5. Verdict and next step
- AGREE: name who merges and in what order relative to other pending merges, and check the task's Done when line is met (TASKS.md). A Feel task is done when it is merged behind a switch and the owner has judged it in the nightly (DIR-D454).
- AGREE with conditions: list the conditions as checkable items.
- DISAGREE: list the P1/P2 findings that must close, and who fixes them.
- Merging (DIR-D454, DIR-D455): the Director merges into `main` on green, meaning release sim tests pass (locally and in the GitHub sim-tests run) plus the Unity wrapper where Unity code changed, and audits merged work in one daily batch, reverting if a finding needs it. Feel work merges behind a Settings switch into the nightly player and the owner judges it there. No other seat merges into `main`.

## 6. Tell the owner
If anything needs the owner, use the spore2-owner-update skill: plain words, what it means for the game, what he decides.
