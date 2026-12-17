---
name: "spore2-audit"
description: "Use when auditing or reviewing a Spore 2 branch, pin or report sent to duet as REVIEW, or deciding whether to accept team work into next/build-3."
---

# Spore 2 audit (duet as auditor)

duet is the team's standing auditor (DIR-D402). An audit ends in one verdict: AGREE, AGREE with conditions, or DISAGREE, posted as a STRATA-002 reply (see the strata-relay-mail skill for format and posting).

## 1. Pin what you audit
- Full fetch first: `git fetch -q --prune origin "+refs/heads/*:refs/remotes/origin/*"`.
- Resolve the branch or short SHA to the full 40-character SHA and audit that exact commit. Name it in the verdict.
- Note the base (which next/build-N or main it sits on). If it sits on an old base, say so and trial-merge into the current next/build-3 to find conflicts.

## 2. Run what can run here
- Model and node suites: run them at the pin and report pass/fail counts (e.g. 293/0).
- Check new tests are actually wired into run.js, not only present in the tree.
- Page, browser and real-phone runs cannot run in this cloud environment (no Playwright browser, acorn version differs). Say so plainly and route them: abacus, or the owner's PC Claude Code session. Never report an unrun check as passing.
- When a result differs between machines, rerun on the same code here before calling it a bug; a pass here plus a fail there is a setup question first.

## 3. Read against the spec
- Read the diff in full and the spec or design of record it implements (SPEC-*, VIEW-CONTRACT, DIR decisions).
- Check claims in the report against files: numbers, hashes, counts. Trace each figure you cite.
- For simulation and save changes: old saves must load as before; flag any change to sim behaviour or save format as needing the Director's and the owner's decision.
- Phone budgets: compare against the stated limits (e.g. 90,000 triangles in the phone view) and say what was traded away.

## 4. Findings
- Id each finding <ITEM>-F<n>, with a severity: P1 blocks merge, P2 must fix before the next step, P3 can wait.
- Each finding cites file:line and says what is wrong and what would fix it, in one or two lines.
- When reviewing another reviewer's findings, AGREE, DISAGREE or CORRECT each one by id, with the reason.

## 5. Verdict and next step
- AGREE: name who merges and in what order relative to other pending merges.
- AGREE with conditions: list the conditions as checkable items.
- DISAGREE: list the P1/P2 findings that must close, and who fixes them.
- Record the decision in the register when acting as interim director, marked interim.
- duet never pushes main: that needs the owner's confirmation to the Director in session.

## 6. Tell the owner
If anything needs the owner, use the spore2-owner-update skill: plain words, what it means for the game, what he decides.