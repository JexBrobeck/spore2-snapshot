# LIVING-GLOBE-001 — developer preflight (LG-Q1: LG-01…LG-06)

Format: `AI-COLLABORATION/DEVELOPER-PREFLIGHT-CHECKLIST.md` (DIR-D94). Scope: **LG-Q1 only** — integration identity and
protected boundaries. LG-Q2…LG-Q6 are out of scope here and require Codex execution.

## 1. Identity

| | |
|---|---|
| Base | `ddc9503` — the FD-POST-01 merge onto main (FRONTDOOR `9c17548` beneath it) |
| Visual stack | `13f407c` (`13f407ca6f6ebe1e5cec0d5fe1871afd8dea84d2`) |
| Candidate | **`26af935`** — merge commit with first parent `ddc9503` and second parent `13f407c` |
| Branch | `candidate/living-globe-001` |
| Preflight commits | `b1d4028` (check, manifest, logs) and this document, docs/evidence only, on top of `26af935` |
| Working tree | clean at the candidate |
| Build command | `node tests/serve.js` — **not run**; the host has no Node and browser execution belongs to Codex |

## 2. Change manifest

`git diff --stat ddc9503..26af935`: **99 files, +9,006 / −235** — 84 added, 15 modified. 31 are code or tests; 68 are the
M2–M5 stack's own design, audit and evidence documents. The full list and per-area reasons are in `manifest.txt`;
`manifest.paths` is the machine-readable list the check compares against.

| Area | Files | Reason |
|---|---|---|
| Globe renderer and lifecycle | `vis3d.js`, `vis3d-surface.js`, `vis3d-surface-core.js`, `vis3d-loader.js`, `vis3d-models.js` | M2–M5 globe, surface and loading changes |
| New modules | `presentation.js`, `vis3d-cache.js`, `vis3d-geo.js`, `vis3d-geo-worker.js`, `vis3d-nav.js` | presentation clock, field cache, worker geography, navigation |
| Page and frame | `index.html`, `frame.js`, `frame.css`, `input.js`, `render.js` | script tags, frame chrome, gesture routing, globe draw |
| Tests | 13 files under `tests/` | 11 new `t_*` suites, 1 new `v_*` suite, `t_rendered_frame` extended, `run.js` registration |
| Documentation | 68 files | the stack's design, audit and capture records |

### The four FRONTDOOR overlap files

The merge was textually clean (no conflict hunks), so the resolution is a semantic review, not an edit. Verified on the
merged tree:

| File | Resolution on the merged tree | Evidence |
|---|---|---|
| `vis3d-loader.js` | FRONTDOOR's CL-004 handler survives: on the flat map the 3D button moves to Globe and then enables; M5's fallback reasons, `lastFallback` and lost-context path are also present | `git diff 13f407c..26af935 -- vis3d-loader.js` is the 8-line CL-004 hunk; one `btn` listener; `no WebGL` text at line 133 |
| `index.html` | M5's `presentation.js` sits after `clock.js`, before the inline boot; `vis3d-nav.js` and `vis3d-cache.js` sit before `vis3d-surface-core.js` and `vis3d-loader.js`; FRONTDOOR's scripts and `#views` markup untouched; no duplicate `<script src>` | `git diff ddc9503..26af935 -- index.html` is 5 added lines and one attribute; `t_loadorder` 5/5 |
| `frame.js` | Banner text still passes through `window.__tidy` (line 436); the Atlas status rail and activity chip are intact; M5 adds its own frame sections without duplicating either | `grep` of `__tidy` and `fr-atlas`; single banner queue entry point |
| `frame.css` | M5 additions are scoped to `body[data-activity="system"]`; the view-switcher grid lives in `frontdoor.css` and is not overridden; no global `html`/`body`/`button` override added | `git diff ddc9503..26af935 -- frame.css` filtered for global selectors: none |

## 3. Protected files

`git diff --name-only ddc9503..26af935` contains none of: `sim.js`, `culture.js`, `saves.js`, `clock.js`, `ledger.js`,
`speech.js`, `persons.js`, `reference/`, `tests/ref_planets.js`, `tests/knockouts.js`, `tests/fixtures/`. The protected
diff is empty, not merely small — that is LG-02 run as a command, not an assurance. No `SAVE_VERSION`, `Math.random`,
schema or RNG line is added to shipped code (LG-03), and no M6, AOD, fauna-R5 or PERF-003 path exists outside
documentation (LG-04).

## 4. Acceptance checks executed — LG-01…LG-06

```
bash AI-COLLABORATION/preflight/living-globe-001/check-lg-q1.sh
```

| Check | PASS condition | Measured |
|---|---|---|
| LG-01 | descends from the authorized FRONTDOOR merge and includes `13f407c` | `26af935` is a merge of `ddc9503` (first parent) and `13f407c` (second parent) |
| LG-02 | protected simulation files identical | empty protected diff |
| LG-03 | no save-schema, RNG, threshold or reference-expectation change | no added matching line in shipped code |
| LG-04 | no unauthorized M6/AOD/fauna-R5/PERF-003 implementation | none outside docs |
| LG-05 | every changed file accounted for | all 99 changed files in `manifest.paths`, and it lists nothing else |
| LG-06 | existing expectations preserved; new tests registered | 11 new model suites in quick+full, `v_locked_orbit` in the browser tier, no assertion removed |

**6 PASS, 0 FAIL, exit 0.** Raw output in `checks.log`.

## 5. Negative controls

Four tampered candidates, each **amended into the merge commit's own tree** so the tamper is inside the diff the check
reads, then checked (`checks-neg.log`). The synthetic baseline is the merge tree plus the preflight folder, amended with
no other change; it passes.

| Tamper | Result |
|---|---|
| none (amended merge tree) | exit 0, ALL PASS — the check is not failing by default |
| a line appended to `sim.js` | exit 1 — LG-02 "protected files changed: sim.js"; LG-05 also flags it, correctly, because `sim.js` is not in the manifest |
| `Math.random()` appended to `vis3d.js` | exit 1 — LG-03 "schema or RNG line added" |
| unauthorized `vis3d-m6-terrain.js` added | exit 1 — LG-04 "unauthorized path(s): vis3d-m6-terrain.js", and LG-05 also flags it |
| `frame.css` removed from `manifest.paths` | exit 1 — LG-05 "missing: frame.css" |

Two defects in the harness were found by these controls and fixed before submission:

1. **CRLF:** on a Windows checkout the manifest list arrived with CRLF, so the first clone baseline failed LG-05 on every
   path. The check now normalises line endings before comparing and passes on both LF and CRLF checkouts.
2. **Freeze semantics:** the first tamper attempt committed the change *on top* of the candidate, and every scenario
   passed — because the check audits the pinned commit, not what sits above it. That is the intended freeze rule
   (§9); the controls now amend the merge tree instead. No product file was involved in either fix.

## 6. Targeted regression

The stack's affected model suites were run on the merged tree in one command:

```
bun tests/run.js --only t_loadorder,t_rendered_frame,t_presentation,t_orbit_cycle,t_identity_roundtrip,t_lifecycle_populated,t_m3_visuals,t_m3r2_biology,t_m4_immersion,t_m5_geography,t_m5_exploration,t_m5r2,t_m5r3
```

**13 of 13 suites, 408 checks passed, 0 failed, exit 0** (`tests-model.log`): load order 5, rendered frame 63,
presentation 45, orbit cycle 20, identity round-trip 14, populated lifecycle 10, M3 visuals 29, M3R2 biology 52,
M4 immersion 14, M5 geography 18, M5 exploration 17, M5R2 27, M5R3 94. `t_rendered_frame` now runs 63 checks; the
diff adds six non-finite transform cases and removes no assertion (LG-06 checks that directly).

All eight touched browser modules parse under Bun: `frame.js`, `frontdoor.js`, `vis3d-loader.js`, `vis3d.js`,
`vis3d-surface.js`, `vis3d-nav.js`, `vis3d-cache.js`, `presentation.js`. No conflict marker remains in any `.js`,
`.html` or `.css` file.

## 7. Evidence

`AI-COLLABORATION/preflight/living-globe-001/`: `check-lg-q1.sh` (the acceptance check), `manifest.txt` (stat plus
reasons), `manifest.paths` (99 paths), `checks.log` (LG-Q1, 6/6), `checks-neg.log` (baseline plus four tampers),
`tests-model.log` (13 suites, 408 checks), `preflight.md`. No screenshots: none are relevant to a source-containment
package.

## 8. Not checked

- **Everything in LG-Q2…LG-Q6**: 3D Switch/Stay behaviour, lost-context fallback, `?frame=0` startup, five-view layout
  at 1400×850 and 400×850, worker lifecycle, cache bounds, orbital orientation, clock isolation, gestures, CL-017
  readability, 10-minute exception runs, phone hardware and performance timings. All require Codex; none is claimed.
- The full model tier and the reference suite (`tests/ref_planets.js`), knockouts, and the browser tiers — not run.
- Fixture import and save round trips through the player interface, and real-time Play after load.
- Whether the imported documentation is complete or internally consistent; this package audits the code boundary.
- The four overlap files were verified by source inspection and the model suites only; their DOM/WebGL behaviour is
  LG-Q2's business, not evidence here.

## 9. Known limitations

- Runtime is the Freebuff-bundled **Bun 1.4.2**, not Node: the host has no `node`. The suites are plain CommonJS and
  passed; the runtime difference is stated rather than hidden.
- The merge was **textually clean**, so there is no resolution diff to show. The four files were reconciled by
  inspection; a reviewer who disagrees with "no edit needed" can see exactly what each parent contributed through the
  two diffs cited in §2.
- The check audits the pinned merge commit `26af935`, not the branch tip, so the preflight commits cannot mask a
  missing product file. The other side of the same coin: a change made **after** the pinned candidate is invisible to
  it. That is intended (freeze on submission), and the negative controls had to amend the merge tree to prove the
  checks can fail.
- Git operations on this host are slow (tens of seconds per diff over the large fixtures and captures); the same check
  runs in seconds on a machine with a warm cache. This affected measurement time only.
- The shell script must run under `bash`; on a fresh Windows checkout with `core.autocrlf=true`, run it as
  `tr -d '\r' < AI-COLLABORATION/preflight/living-globe-001/check-lg-q1.sh | bash -s` if the shell rejects CRLF.

## 10. Findings

- No P0/P1/P2 at source level for LG-Q1.
- **Two harness defects** (CRLF comparison, and tampering above the pinned candidate) found by the negative controls
  and fixed before submission (§5). Product untouched.
- **Process correction adopted:** after FD-POST-01's prose/log mismatch (the base control was 11 PASS / 2 FAIL, not
  12/1), every count in this preflight is copied from the log's own summary line, not recomputed from memory.
- No product defect is recorded as fixed here: this candidate is the stack as published, not a repair.

## 11. Audit request

Read `ddc9503..26af935` (the merge commit and its two parents) and run
`bash AI-COLLABORATION/preflight/living-globe-001/check-lg-q1.sh`. Please confirm: (a) LG-01 ancestry and parentage;
(b) the protected simulation, ledger, persons, reference and fixture files are identical to `ddc9503`; (c) no
save-schema, RNG or threshold change, and no unauthorized M6/AOD/fauna-R5/PERF-003 code entered; (d) all 99 changed
files are accounted for; (e) the new suites are registered in the right tier and no existing assertion was removed.
**Out of scope:** LG-Q2…LG-Q6 (browser, geography/lifecycle, presentation, navigation, combined release), visual
quality, Codex execution, and any audit of the imported documentation.
