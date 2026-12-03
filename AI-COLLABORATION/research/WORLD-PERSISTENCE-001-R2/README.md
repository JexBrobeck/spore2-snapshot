# WORLD-PERSISTENCE-001 R2 — Canonical Settlement Bridge

**Research only; not accepted; no game modifications.** Owner GPT-6.2, 2026-12-02. R1 remains immutable. R2 is an independent read-only bridge, not a replacement for LP-01, CIV-ADAPTER-02 or INTEGRATION-RESEARCH-001. The missing original research archives prevent complete overlap reconciliation; compare before integration.

## Evidence tiers

* Source inspection at `15906d9d6eabf4a82be04e2616980b7f793bd9ab` via GitHub. Main independently confirmed at `5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5` earlier in this investigation.
* Actual committed `tests/fixtures/settled.s2w.txt`, blob `ade447c82c76a586f4e0829b33981a89130d2a92`, retrieved through GitHub. S2W base64 decoded and gzip DEFLATE independently decoded in the connector execution environment; verified gzip trailer CRC32 `0785ccf6` and uncompressed length 3,770,369 bytes; parsed tagged JSON and resolved references for the selected fields. The compact JSON extract was transcribed from that output into `fixtures/settled-extract.json`; not the full save, not a restored Planet, not independently byte-verified against the source within Node. The host gate checks exact field equality against original save bytes to catch transcription errors.
* Executed Node tests: 27/27 against the extract and adversarial variations. `evidence/test-output.txt` and `evidence/projection.json` are original outputs. No timing benchmark or production acceptance claim.
* Host gate prepared but NOT RUN: the sandbox cannot resolve github.com and does not have the pinned game checkout. Run on clean R2 after performance captures. PowerShell unavailable here; payload checks only, no native execution claim.

## Contract

`projectSnapshot(P, {worldId,snapshotId})` copies relevant recorded fields into a detached read-only-by-convention view. Explicit namespace inputs are mandatory; a seed is not a world identity. Settlement and family-line keys are world-scoped; home ordinals and ruin-summary ordinals are snapshot-scoped. Caller must supply a unique snapshot namespace for each distinct snapshot; a repeat of the same namespace on differing input is not automatically detected. No true site/structure IDs, footprints or physical dwelling counts are fabricated. No inferred citizen, builder or owner beyond the recorded household-line association. The source model is not advanced or mutated. States 0/1/2/3 map to occupied/vacant/ruin/footing. Other states are marked unknown. Missing lists differ from recorded empty lists. Ruins remain aggregate summaries. Owner links are scoped by settlement; unresolved links are explicit warnings.

`style.recorded` is the retained style version fields. If the requested version has been discarded, `fallback-version` is explicit. The `display` view may contain the current poor/rich overlay and default form; it is not a historical reconstruction. Prior-culture footing records (`v=-1`) remain unknown. `y/g` are recorded construction-or-renovation dates, not proof of original construction. `physicalDwellingCount` is null because the canonical model treats each house record as several households. `requirePersistentImport` fails closed: R1 import is unsupported. A real migration requires a separately approved identity/footprint and representation policy. No save schema proposal is authorized here.

## Run

```
node --test tests/bridge.test.mjs
node tests/host-check.mjs <absolute path to clean pinned R2 checkout>
```

The second command uses the repository's own `tests/lib.js` / `openFixture`, checks the embedded extract against the raw save, checks head/cleanliness before and after, verifies repeated projection and source fingerprints, and reconciles counts for settled, mature, ancient, wartorn and realms. Optional filenames after the checkout path select cases; no partial run counts as full host gate. Any failure remains evidence; do not edit legacy fixtures to pass. Host gate may find legitimate additional schemas or missing fields; report rather than silently coercing. Do not run concurrently with performance measurements.

## Actual extract observations

Year 45, seed 4242, 144×72 grid, Gripper lineage 16. Ilquer: 74 residents, six homes, three occupied, three vacant. Zelverholm: 74 residents, six occupied homes. Nornora: zero population, empty homes, one retained household line. Total 148 people, 12 house records, 9 occupied, 3 vacant, 5 household lines, zero ruin summaries. Exact recorded style v0, form lean, roof thatch, wall mud. No individual geographic coordinates. The numbers are source observations, not estimates of literal dwellings.

## Next gate

R3 research may develop a **proposed** deterministic terrain-aware site planner on independent synthetic geography; it must not label proposed coordinates as legacy history. Before game integration, choose between representative building blocks and literal dwellings, formalize site allocation during causal construction, decide what identity survives rebuild/conquest, and define bounded history. R4 must reconcile exact individual/cohort membership and fractional household weights without camera-driven births or double counting. Never modify the existing causal simulation or save format without explicit authorization.
