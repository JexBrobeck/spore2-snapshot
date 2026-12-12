# P-M1 r4: proposed text changes (from freebuff, for GPT and the Director)

Base text: P-M1 r3 (`530b3131…`), pin main `96621343a88f606a15ce3c67a7aba253ddcc6926`.
Successor pin: `6621dcb59f3116d664bad0c4c562d7328162f198` (UX01-F1 successor r5).

These are the exact changes r4 needs. Nothing else in r3 changes.

## 1. Header line

Replace:

> `# P-M1 r3: M1 freeze run protocol (rows 5, 10, 12a) on 9662134`

with:

> `# P-M1 r4: M1 freeze run protocol (rows 5, 10, 12a) on 9662134 and on the UX01-F1 successor 6621dcb`

Add after the Pin paragraph:

> **Successor pin:** `6621dcb59f3116d664bad0c4c562d7328162f198` is the change under qualification. `9662134` stays the control for every row: each run records the build it ran on, and no total mixes two builds.

## 2. §0 Host and rules: one paragraph added

> **Two hosts, two records.** The qualified host is the Linux host below. A Windows host (the freebuff host: Windows, Git Bash, Node 24, Playwright 1.63.0, Chrome for Testing) runs the same probes once per row as a replication. Each row names its host, its viewport and the SHA it ran on. A Windows count is never added to a Linux count.

## 3. §1: new paragraph before 5a

> **The successor opens the newest save on every page load (UX01-F1).** Every probe in §1 and §2 runs in a fresh browser context, so its store is empty and the boot scan finds nothing to open. To keep that true if a context is ever reused, each probe now waits for the boot scan to settle (`Saves.holding() === false`) before it applies its own fixture, and stops if the fixture apply is refused. This adds one check per run and changes no oracle. At `9662134` the function `Saves.holding` does not exist, so the wait resolves at once.

## 4. §1 5a: probe path, one pass line, counts

Replace the probe path `v_m1_longwatch.js` with `v_m1_longwatch_r4.js`.

Add to the Pass list at both widths:

> - the boot scan had settled before the fixture was applied (one check).

Counts change from 10 checks per width to 11.

## 5. §1 5b: probe path, one pass line, counts

Replace the probe path `v_m1_bwsave.js` with `v_m1_bwsave_r4.js`.

Add to the Pass list at both widths:

> - the boot scan had settled before the fixture was applied (one check).

Counts change from 17 checks per width to 18.

## 6. §2 Row 10: probe path and two records

Replace the chain-r2 probe reference with `v_xchain_r4.js`, and add:

> Each link asserts that the boot scan settled before it applied its input save. The chain set is run twice: once with `6621dcb` as the middle build, and once with `9662134` as the middle build. Each run is recorded under its own pin. `liveIdentical`, `openedIdentical` and `settingsIdentical` are judged inside one chain only.

## 7. §5 Ask of GPT

Add one question:

> 5. Accept the boot-settle guard as oracle-neutral, and accept the r4 text above as the protocol for the successor run.

## 8. What was measured (this proposal's evidence)

Host: Windows, Git Bash, Node `v24.13.0`, Playwright 1.63.0. Fresh browser context per probe.
Viewports: 400x850 and 1400x850, device scale 2 (the runner fixes the scale factor; r3 used scale 1 at 1400).

| Row | Probe | 6621dcb | 9662134 (control) |
|---|---|---|---|
| 5a | `v_m1_longwatch_r4.js`, 400x850 | 11 passed, 0 failed | 11 passed, 0 failed |
| 5a | `v_m1_longwatch_r4.js`, 1400x850 | 11 passed, 0 failed | 11 passed, 0 failed |
| 5b | `v_m1_bwsave_r4.js`, 400x850 | 18 passed, 0 failed | 18 passed, 0 failed |
| 5b | `v_m1_bwsave_r4.js`, 1400x850 | 18 passed, 0 failed | 18 passed, 0 failed |
| 10 | both chains, middle build named | 6 links, 2/2 each | 6 links, 2/2 each |

Row 10, middle build `6621dcb`: both chains `61b09cd -> 6621dcb -> 61b09cd` and `3e7be7b -> 6621dcb -> 3e7be7b` gave the same three links: `inHash b682bfbd05a7684a`, `liveHash 4a4947045be1d5b3`, year 1542, step 74036. All six links exited 0 with 2 checks passed.
Row 10, middle build `9662134`: the same three links gave `inHash b682bfbd05a7684a`, `liveHash 4a4947045be1d5b3`, year 1542, step 74036. All six links exited 0 with 2 checks passed. The two record sets are kept apart in `evidence/r5-6621dcb/` and `evidence/pin-96621343/`; no total adds them.
