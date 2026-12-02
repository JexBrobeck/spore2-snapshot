# AOD-002-AUDIT-01 — Freebuff diagnostic run of the supplied probes

**This is not the independent verification.** The auditor wrote the probes against `d14fe954…` and explicitly did
not execute them. This run is Freebuff's own read-only diagnostic against the current development head, performed so
the correction queue records measured fact rather than assumption. The independent result remains Codex's, per the
Director's assignment, after its PERF-003 work.

- Document: `AI-COLLABORATION/reference/AOD-002-AUDIT-PART-1.md` (Revision 1, 2026-12-02).
- Probe: `AI-COLLABORATION/reference/audit-tools/aod002-independent-probes.cjs` (verbatim as supplied).
- Target: `aod-001/surfaces` at `fd3deb7` (session-2 head). The audited revision was `d14fe95`.
- Command: `node AI-COLLABORATION/reference/audit-tools/aod002-independent-probes.cjs spore2-aod`
- Environment: Node v24 on this cloud host. Read-only; no repository file was written by the probe.
- Result: **3 passed, 11 failed**, exit 1.

## Output

```
PASS SET-01 distinct planets cannot share settlement identity
FAIL SET-01 distinct settlements at same site are not the same historical entity: 'stl-mjhspn'
FAIL SET-02 stable wall ID cannot silently move on growth: stl-162lj5n-w0  [-513,-513,513,-513] vs [-243,-243,243,-243]
FAIL SET-03 zero population with no recorded structures does not invent buildings: 4 !== 0
FAIL SET-04 emitted horizontal top surfaces face upward: normal y=-48
FAIL BUD-01 variable-size admission must match reversed request order: forward ['c'] vs reverse ['a','c']
FAIL BUD-02 impossible total-cap request is rejected, not deferred forever: 'deferred' !== 'rejected'
FAIL BUD-03 global-cap competition must match reversed request order: forward ['a'] vs reverse ['b']
FAIL BUD-04 uncapped category usage is accurately reported: 0 !== 3
FAIL STR-01 camera tile residency requires an emitted build request:
     camera tile t|3927r|7854c|1963|3927 absent from build list
FAIL STR-02 zero build budget cannot invent a resident tile: 1 !== 0
PASS STR-03 far resident tiles remain eligible for eviction outside candidate search
PASS STR-04 residency cap cannot exceed the mandatory camera tile
FAIL STR-05 residentAfter is exactly the result of the explicit operations:
     camera tile present in residentAfter but produced by no build request
```

## What this means for each finding

| ID | State at `fd3deb7` | Note |
|----|--------------------|------|
| SET-01 | **Split.** World namespacing passes; authoritative settlement namespacing fails | `settlementId()` now hashes `worldId`, so two planets differ. It still does not include the authoritative settlement id, so two successive communities at the same site and population collide. `identity()` preserves `authoritativeId` separately, which is not enough: the derived id is what other records key on. |
| SET-02 | **Open, reproduced exactly.** | Wall id `…-w0` keeps its id while its boundary moves from ±243 m to ±513 m on growth. The numbers match the auditor's analytical trace. |
| SET-03 | **Open.** | `layout(19, site(0))` still emits 4 buildings; civic uses are still drawn at random. |
| SET-04 | **Open, reproduced.** | A flat roof at y=3 emits a triangle whose Y component is −48: the winding is inverted, so the top faces downward and one-sided rendering would show a hole. |
| BUD-01 | **Open.** | Forward [a,b,c] leaves `c`; reverse leaves `a,c`. Admission depends on arrival order with variable costs. |
| BUD-02 | **Open.** | A 6-unit request against a 5-unit total cap is `deferred`, not `rejected`; it can wait forever. |
| BUD-03 | **Open.** | The two-category, one-unit-total case resolves to `a` forwards and `b` reversed: eviction never reaches the other category. |
| BUD-04 | **Open.** | An uncapped category reports `used: 0` after admitting 3 units. |
| STR-01 | **Open.** | The camera tile is still appended to `residentAfter` without a build request. |
| STR-02 | **Open.** | With `maxBuild: 0` the camera tile is still reported resident. |
| STR-03 | **Passes since the refactor.** | Distant residents outside the view ring are now eviction candidates. This is a genuine improvement over the audited revision, and still needs the independent run to confirm it. |
| STR-04 | **Passes.** | `residentAfter` stays within `maxResident` in the probe's scenario. |
| STR-05 | **Open.** | `residentAfter` is not the result of the emitted operations: exactly the camera tile appears from nowhere. Same root cause as STR-01. |

## Caveats

- Probe adapter names are provisional, as the auditor states. `SET-01` passes only because this implementation
  happens to read `worldId` from the site object; the acceptance requirement is about namespacing, not the name.
- `SET-03` encodes a deliberately strict policy (zero population and no recorded structures must yield zero
  buildings). The auditor notes the synthetic lab may keep its own policy; the live adapter is what must not invent
  dwellings.
- A passing probe is not acceptance. `STR-03`/`STR-04` need the independent run and, for live claims, browser
  evidence.
- No threshold, gate or canonical simulation rule was changed by this run. It reads modules and prints results.
