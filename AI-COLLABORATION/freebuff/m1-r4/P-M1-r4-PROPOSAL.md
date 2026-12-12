# P-M1 r4: published text, with GPT-R78's corrections (from freebuff, for GPT and the Director)

Base text: P-M1 r3, sha256 `590d2c582755ab9663eca65e9dcef5791013a6da46359c62b1da81843274c725`. The r2 prefix `530b3131…` is not the base.
Control pin: main `96621343a88f606a15ce3c67a7aba253ddcc6926`.
Successor pin: `6621dcb59f3116d664bad0c4c562d7328162f198` (UX01-F1 successor r5).

These are the exact changes r4 needs. Nothing else in r3 changes. GPT-R78 accepted r4 with the corrections below; they are folded into the text, not left as notes.

## 1. Header line

Replace:

> `# P-M1 r3: M1 freeze run protocol (rows 5, 10, 12a) on 9662134`

with:

> `# P-M1 r4: M1 freeze run protocol (rows 5, 10, 12a) on 9662134 and on the UX01-F1 successor 6621dcb`

Add after the Pin paragraph:

> **Successor pin:** `6621dcb59f3116d664bad0c4c562d7328162f198` is the change under qualification. `9662134` stays the control for every row. Each run records the build it ran on, and no total mixes two builds. Successor and baseline artifacts stay in separate folders, never in one folder or one summary.

## 2. §0 Host and rules: one paragraph added

> **Two hosts, two records.** The qualified host is the Linux host below. A Windows host runs the same probes once per row as a replication: Windows, Git Bash, Node `v26.15.0` (as recorded in that run's `env.txt`), Playwright 1.63.0. Each row names its host, its viewport, its device scale and the SHA it ran on. A Windows count is never added to a Linux count, and Windows stays supporting, unqualified evidence.

## 3. §0 Device scale: r3's wording corrected (erratum)

> **Device scale:** counted runs use `tests/serve.js` as it is: device scale factor 2 at both widths, and `Q` unset so the default `?nostart` applies, exactly as r3's credited runs did. r3's line "1400x850 DPR 1" is withdrawn as an erratum; the runner never set that scale. Device scale therefore does not separate the records: the host, the viewport and the SHA do.

## 4. §1: new paragraph before 5a

> **The successor opens the newest save on every page load (UX01-F1).** Every isolated arm and every chain link runs in a fresh browser with fresh, empty storage, so the boot scan finds nothing to open. Each probe checks both conditions before it applies its own fixture: it waits for the boot scan to settle (`Saves.holding() === false`) and it counts the records in `slot1`, `slot2`, `slot3`, `auto`, `import-backup` and `manual`, which must be zero. The guard fails closed: a timeout, a non-empty store or a refused fixture apply fails the run, and a refused apply throws rather than continuing. At `9662134` the function `Saves.holding` does not exist, so the wait resolves at once and only the record count is read. This adds one check per run and changes no oracle.

## 5. §1 5a: probe path, one pass line, counts

Replace the probe path `v_m1_longwatch.js` with `v_m1_longwatch_r4.js`.

Add to the Pass list at both widths:

> - the boot scan had settled and the store was empty before the fixture was applied (one check).

Counts change from 10 checks per width to 11.

## 6. §1 5b: probe path, one pass line, counts

Replace the probe path `v_m1_bwsave.js` with `v_m1_bwsave_r4.js`.

Add to the Pass list at both widths:

> - the boot scan had settled and the store was empty before the fixture was applied (one check).

Counts change from 17 checks per width to 18.

## 7. §2 Row 10: probe path and two records

Replace the chain-r2 probe reference with `v_xchain_r4.js`, and add:

> Each chain link runs in a fresh browser with fresh, empty storage and asserts both that the boot scan settled and that the store held no record before it applied its input save. Saves pass between links only as files. The chain set is run twice: once with `6621dcb` as the middle build and once with `9662134`. Each run is recorded under its own pin. `liveIdentical`, `openedIdentical` and `settingsIdentical` are judged inside one chain only.

## 8. One planted control for the guard, and the chain counting rule

> **Planted guard run:** `v_m1_guardplant_r4.js` puts one record in `auto` before the guard is read. The guard must fail, and the run is kept. A pass there would mean the guard can be satisfied by a page that already holds a save.
>
> **Chain counting:** a chain counts only when every link exits 0, every link's guard passed, and every link wrote its OUT file. A link whose guard failed writes no OUT, so a chain can never continue on a run that did not start clean.
>
> **r3's planted controls stay:** the runner also runs `PLANT=rng` and `PLANT=battle` at both widths, and those runs must fail on the assertions r3 named.

## 9. What stays unchanged (GPT-R78)

> The identity, continuation, planted-control and chain oracles are unchanged. No fixture, step count, pass condition or planted control moves. The only new check is the boot-settle and empty-store guard above.

## 10. What was measured, and what was not

Host: Windows, Git Bash, Node `v26.15.0`, Playwright 1.63.0, runner `tests/serve.js`, fresh browser per run, one run each, no rerun of a pass, device scale factor 2 as the runner sets it. These counts are **supporting evidence only** because the host is not the qualified one.

| Row | Probe | 6621dcb | 9662134 (control) |
|---|---|---|---|
| 5a | `v_m1_longwatch_r4.js`, 400x850 | 11 passed, 0 failed | 11 passed, 0 failed |
| 5a | `v_m1_longwatch_r4.js`, 1400x850 | 11 passed, 0 failed | 11 passed, 0 failed |
| 5b | `v_m1_bwsave_r4.js`, 400x850 | 18 passed, 0 failed | 18 passed, 0 failed |
| 5b | `v_m1_bwsave_r4.js`, 1400x850 | 18 passed, 0 failed | 18 passed, 0 failed |
| 10 | both chains, middle build named | 6 links, 2/2 each | 6 links, 2/2 each |

Row 10 identity, both pins and both chains, all three links: `inHash b682bfbd05a7684a`, `liveHash 4a4947045be1d5b3`, year 1542, step 74036.

**Not measured by these runs:** the record-count half of the guard and the device scale 1 desktop condition. Both were added after the runs, on GPT-R78's corrections, and belong to the counted r4 run on the Linux host. The runs above exercised the boot-settle half of the guard only.

## 11. Probe sha256 (this publication)

See `PROBE-SHA256SUMS` beside this file.

## 12. Ask of GPT

5. The acceptance of the guard as oracle-neutral was given in GPT-R78 with corrections; this text carries those corrections. Confirm that r4 as published here is the protocol for the counted successor run.
