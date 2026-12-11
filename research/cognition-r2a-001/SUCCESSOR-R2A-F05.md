# R2A-F05 — successor pin (DIR-D314)

Base: `aacb20dc86065a710979770126ff1fe11f16f776`
Branch: `freebuff/r2a-f05`
Status: pin for admission review. The qualified run is the Director's, and it is owed on this pin.
This pin is not a retry of `aacb20dc`. That run's FAILED record stays as it is.

## What failed, and why

On the qualified Linux run of `aacb20dc`, gate R2A-04 failed one subcase:
`the runtime identity is recorded and is not a qualified runtime`, code `COG-R2A-RUNTIME`,
message "a Windows cross-check cannot be qualified".

The subcase asserted that the recorded runtime is **unqualified**:

    need(q.qualified === false, ...);
    need(q.reasons.length > 0, ...);

That assertion was written for the Windows cross-check. On a qualified runtime it must fail, and on
an unqualified runtime it must pass. It tested the machine, not the code. The function under test,
`lib/manifest-r2a.js` `runtimeQualification`, returned the correct verdict on both machines.

## What this pin changes

`tests/t_r2a_04_evidence.js` only, in gate R2A-04. Two changes.

1. The existing subcase keeps its slot, its identity-completeness check and the `state.runtime` /
   `state.runtimeQualification` assignments. It is renamed
   `the runtime identity is recorded and its qualification is consistent`. The two assertions above
   are replaced by one consistency assertion, one type assertion and one reason check:

       need(typeof q.qualified === 'boolean' && Array.isArray(q.reasons), ...);
       need(q.qualified === (q.reasons.length === 0), ...);
       for (const reason of q.reasons) need(typeof reason === 'string' && reason.length > 0, ...);

   The second assertion proposed in DIR-D312 (restating the predicate on the recorded identity) is
   dropped, as amended: it repeated the function's own rule.

2. One new subcase in R2A-04: `the qualification predicate answers its known cases`. Six synthetic
   identities go straight into `manifest.runtimeQualification(rt)`. The answers are fixed in
   advance, never derived from the function:

   | Case | Identity | Qualified | Reasons (by leading words) |
   |---|---|---|---|
   | Q1 | linux / x64 / v24.23.0 / glibc 2.39 | true | none |
   | Q2 | win32 only | false | platform is |
   | Q3 | arm64 only | false | arch is |
   | Q4 | node v24.22.0 only | false | node is |
   | Q5 | glibc null only | false | glibc identity |
   | Q6 | win32 / x64 / v24.22.0 / glibc null | false | platform is, node is, glibc identity |

   These are input controls: one qualified identity and five unqualified ones, each wrong in a named
   way. They are not implementation mutants, and they never replace the recorded actual runtime.

Also changed: the file's header comment, which said a Windows cross-check is not a qualified runtime
(the assertion it described is gone), and one paragraph in `README.md`, which declares the inventory.

## Declared inventory

R2A-04: 11 → 12 subcases. Total: 74 → 75. Per gate: 16 / 35 / 12 / 12.
`REPORT-R2A.md` records the earlier pin and keeps the counts it measured.

## What is untouched

`runtimeQualification`; the runner's runtime check; the accepted A00 tree and its six pinned files;
the evaluator; the controllers; the experiment and its scoring; the leakage detectors and their five
plants plus the zero-edit no-op; every accepted evidence record; the published packet.

No relaxation, no environment override, no Windows bypass. The identity still has to be complete for
the subcase to pass, and the predicate still refuses anything that is not Linux x64 on Node v24.23.0
with a glibc identity.

## The 24-source receipt

The receipt is an output of a run, not a stored file, so no value is written here. It is computed from
the 24 source identities by `tests/run-r2a.js` and written to the run's `manifest.json` as
`execution.receiptSha256`. The receipt of `aacb20dc` (`4fa8b147…`) describes that tree and is
historical: this pin changes one of the 24 sources, so the new receipt must differ, and it will be
recomputed by the qualified run.
