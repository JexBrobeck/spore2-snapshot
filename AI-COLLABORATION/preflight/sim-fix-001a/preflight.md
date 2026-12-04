# Preflight — SIM-FIX-001A (TECH-01: an answer or an idea never wipes research progress)

**Branch:** `candidate/sim-fix-001a`, cut from `main` `61b09cd`. **Spec:** `SPEC-SIM-FIX-001A.md` (DIR-D111); scope and check list DIR-D107. **Audit tier:** Standard.

## The defect and the change

`teach()` replaced the active project whenever the chosen skill differed from it:

```js
if (!sp.learning || sp.learning.id !== sk.id) sp.learning = { id: sk.id, prog: 0 };
```

That discarded the progress made toward the project being left and ignored any stored progress for the project being taken up. It is now the autonomous switch's bookkeeping (the ten-year choice in `sim.js`):

```js
if (!sp.learning || sp.learning.id !== sk.id) {
  const keep = sp.progress || (sp.progress = {});
  if (sp.learning) keep[sp.learning.id] = sp.learning.prog;
  sp.learning = { id: sk.id, prog: keep[sk.id] || 0 };
  delete keep[sk.id];
}
```

Applies to every `teach()` caller (DIR-D107): `closeview.js:189` (the player's answer) and `closeup.js:1173` (an idea taking hold). No rate, threshold, 0.999 cap, per-answer limit, `sp.taught`, idea frequency, prerequisite, RNG or save-schema change — `sp.progress` already exists and is saved. The only simulation edit is this statement.

## Evidence

New suite `tests/t_teach_progress.js` (SF-A01…A12 and the control scenario). The base and reverted runs use the same file with `GAME` pointed at another tree, so the same assertions decide all three cases.

| Run | Result | Log |
|---|---|---|
| Candidate | **12 passed, 0 failed**, exit 0 | `checks-candidate.log` |
| Base `61b09cd` | 7 passed, **5 failed** (SF-A01, A02, A03, A04, A11), exit 1 | `checks-base.log` |
| Reverted (candidate minus the statement) | 7 passed, **5 failed**, same five, exit 1; stdout identical to base and `sf.trajectory` identical (`da0337b019db73dd`) | `checks-reverted.log` |
| `t_talk`, candidate | **6 passed, 0 failed**, exit 0 (including the new SF-A16) | `t_talk-candidate.log` |
| `t_talk`, base | 5 passed, **1 failed** (SF-A16), exit 1 | `t_talk-base.log` |
| `t_herds`, `t_knowhow`, `t_towns`, candidate | behavioural **3/3, 3/3, 4/4** pass; each suite's single failure is its exact-world line on this host's digest (`6342544e918cd59e`) — see SF-A15 | `t_herds.log`, `t_knowhow.log`, `t_towns.log` |

The five base failures are the authorised negative control: A01–A03 as the spec names, plus A04 (the restored entry is left in `sp.progress` and would be counted twice) and A11 (the close-up's idea call wipes the project set aside — the same rule, reached through the other production caller).

Scripted control scenario: three answers (tools → shelter → tools) and two years. Candidate keeps `{tools: 3.20e-6, learning tools}`; base and reverted keep an empty `progress` and end on `tools` with a single step — bit-identical trajectories, as the reverted control requires.

## SF disposition

| ID | Disposition |
|---|---|
| SF-A01 | **PASS candidate, FAIL base.** Switching A→B leaves A's progress in `sp.progress`. |
| SF-A02 | **PASS candidate, FAIL base.** Stored B progress (0.2) is restored before the increment. |
| SF-A03 | **PASS candidate, FAIL base.** Answer → switch → answer back restores A and adds one step. |
| SF-A04 | **PASS candidate, FAIL base.** The restored entry is deleted; A is kept once. |
| SF-A05 | **PASS both.** Same-project teaching adds exactly the existing increment (unchanged behaviour). |
| SF-A06 | **PASS both.** No previous project, no stored progress → starts at zero and adds one step. |
| SF-A07 | **PASS both.** A same-year rejection and a lineage with nothing in reach both leave state untouched. |
| SF-A08 | **PASS both.** An unreachable requested skill still falls back to the active project. |
| SF-A09 | **PASS both.** Progress stops exactly at 0.999; no skill is granted. |
| SF-A10 | **PASS both.** tell : ask : story : idea increments stay 1 : 0.2 : 0.2 : 0.5. |
| SF-A11 | **PASS candidate, FAIL base.** `teach(id, skill, 'tell', 'idea')` — the close-up's local-consensus call — keeps the project set aside and restores the one taken up. |
| SF-A12 | **PASS both.** Save/reload keeps active 0.31 and stored 0.22, one entry, no duplication. |
| SF-A13 | **PASS (behavioural).** The three protected suites' behavioural checks all pass on the candidate: `t_herds` 3/3 (predator-pair rise, overgrazing recorded, hunting thins the ground), `t_knowhow` 3/3, `t_towns` 4/4. Their only failure is the exact-world digest, which is SF-A15's environment question. The scripted control scenario is identical between base and reverted. |
| SF-A14 | **PASS (reverted control).** Candidate minus the statement reproduces the base exactly: identical stdout and identical `sf.trajectory` (`da0337b019db73dd`). |
| SF-A15 | **BLOCKED on this host.** Exact-world digests need the qualified runtime (GATE-RUNTIME-001). `main` here does not yet carry the gate, so `t_herds`, `t_knowhow`, `t_towns` run their exact-world assertion ungated and report `6342544e918cd59e` against `1738def7c7ddf5d5` — the value the fate probe independently reports for this Windows/Bun host, so it is an environment result, not a simulation change. Each suite's behavioural checks pass (above). Must be re-run on Linux x64 Node 24.23.0 once the gate merges. |
| SF-A16 | **PASS candidate, FAIL base.** Added to `t_talk`: answer → switch to another reachable skill → answer back, asserting the returned progress is `first.prog + step` rather than a fresh step. |

## Limitations

- SF-A15 needs the qualified runtime and the gate merged; it is reported incomplete, not passed.
- The base and reverted controls were run with the candidate's test file against the base tree (`GAME`), which is the project's planted-defect mechanism; the test file itself is new on this branch.
- The close-up's shared-insight path (HYPER-AUDIT F-07, suspected) is untouched, as the spec states; it is a separate candidate if confirmed.
- No physical-device or browser run applies: the change is model-only and the game's page tests do not call `teach()`.
