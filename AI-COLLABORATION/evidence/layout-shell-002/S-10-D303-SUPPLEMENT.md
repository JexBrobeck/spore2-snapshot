# S-10 — DIR-D303 supplement: the F2 diff, with main as the control

Candidate: `eb938df` (frozen). Control: `4dc39a8` (main). Evidence only. No product file and no harness file was changed.

Branch: `freebuff/ls2-s10-dispositions`. Date: 2026-12-09.

This document amends D301-F2. It answers two questions:

1. Does the world digest move on main at a selecting tap, how often, and through the same records?
2. For a moving case on `eb938df`, which fields differ, path by path?

## 1. Rules used for the comparison

- **Canonical JSON.** Object keys are sorted at every level. Array order is kept. A missing key stays missing; it is not written as `null`. No other value is changed. Only two markers are used: `#NaN`/`#Infinity`/`#-0` for those numbers, and `<cycle>` for a repeat reference. Neither marker occurs in the changed paths below. These rules are stricter than the D301 run, which sorted keys only at the top of the record.
- **Raw serialization.** Insertion order, as `JSON.stringify` writes it, with a cycle cut at the repeat. It is used only to test for key-order movement.
- **Settled start.** Restore, then wait 1600 ms (D301-F1 asks for at least 1500 ms), then take **two** reads 500 ms apart. A tap runs only when the world digest, the planet canonical form and the roamer canonical form are all equal in those two reads.
- World, settings, RNG, bank, year, step counter and `_half` are read with `ls-authority` `SNAP({leave:true})` and the wrapped `planet.step`.

Every tap below started from a state that passed that check:

- no-tap pairs: 5 of 5 stable;
- taps on main: 12 of 12 stable;
- taps on the candidate: 12 of 12 stable.

## 2. Does the world digest move at a selecting tap?

Same fixture, same device (Chromium 430 × 932), same twelve screen points, same tap method (pointerdown + pointerup on the map canvas), and a stable start before each tap.

| Build | Taps | World digest moved | Canonical planet / roamer differed |
| --- | --- | --- | --- |
| main `4dc39a8` | 12 | 0 | 0 |
| candidate `eb938df` | 12 | 4 | 4 |

The four moving taps on the candidate:

| Tap | point | probe cell | world before → after | planet path | roamer path |
| --- | --- | --- | --- | --- | --- |
| 2 | 45 % / 60 % | 65, 24 | `4a4947045be1d5b3` → `c28ba1eda6d88393` | `._depC[3521]` | `.P._depC[3521]` |
| 4 | 50 % / 70 % | 67, 28 | `4a4947045be1d5b3` → `45a87171c3a95d87` | `._depC[4099]` | `.P._depC[4099]` |
| 9 | 50 % / 90 % | 65, 35 | `4a4947045be1d5b3` → `9375e98d56ce2758` | `._depC[5105]` | `.P._depC[5105]` |
| 11 | 70 % / 70 % | 73, 28 | `4a4947045be1d5b3` → `d406e84d32d287cd` | `._depC[4105]` | `.P._depC[4105]` |

Index relation: `k = j × 144 + i`, with `W = 144`, `H = 72`, `N = 10368` on both builds.

**The screen-point comparison does not compare cells.** The two builds hold different cameras. At the same screen point, main read camera 11.037, 20 and the candidate read 65.076, 20 (the retained-camera field, already in the allowlist from D298). Main therefore inspected cells near x = 11; the candidate inspected cells near x = 65. A 0/12 against 4/12 at different cells says nothing about the builds.

## 3. The same cell on both builds

The camera was set to the same place on both builds, then one tap at the centre of the canvas. Both builds read the same camera before and after the tap, the same probe cell, and the same world digest before the tap.

| Build | camera forced | probe cell | `_depC[3521]` before | `_depC[3521]` after | world before → after |
| --- | --- | --- | --- | --- | --- |
| main | 65, 24 | 65, 24 | gap | filled | `542516712b764bef` → `ffac50d1fbc94c88` |
| candidate | 65, 24 | 65, 24 | gap | filled | `542516712b764bef` → `ffac50d1fbc94c88` |

The second cell, 65, 20 (`k` = 2891), has a filled entry in the saved picture; a tap there leaves the digest at `542516712b764bef` on both builds. A cell that is already cached does not move the digest.

**The behaviour is identical on main and on the candidate, value for value.** The world digest after the same tap is the same string on both builds.

## 4. The field diff on a moving case

Every moving case on the candidate produced **one** differing path in the planet record and **one** in the roamer record. The canonical forms differ, so this is content, not key order. The raw serializations differ only because the value differs.

| Path | Before | After |
| --- | --- | --- |
| `planet._depC[3521]` | `null` | `{copper: 0, tin: 0, iron: 0, gold: 0, coal: 0, obsidian: 0}` |
| `planet._depC[4099]` | `null` | the same six-key record |
| `planet._depC[5105]` | `null` | the same six-key record |
| `planet._depC[4105]` | `null` | the same six-key record |
| `roamer.P._depC[k]` | `null` | the same object, reached through the roamer's planet reference |

The `null` is a **gap** in the saved array, not a stored null. In memory the slot is `undefined` (a hole in `new Array(N)`); `planet.snapshot()` writes it into the save picture as `null`. The loaded world keeps its gaps as gaps on purpose (`sim.js:2926`, note "build 85").

No other field differs. The number of keys is 162 before and after in every case. `settings`, RNG, bank, year, step counter and `_half` did not change, and no step ran.

## 5. The mechanism

`sim.js:2950-2953`:

```
depositsAt(k) {
  if (this._depKey !== key || !this._depC) { this._depKey = key; this._depC = new Array(this.N); }
  return this._depC[k] || (this._depC[k] = this.depositsAtNow(k));
}
```

- `_depC` is a per-cell cache of what lies in the rock. `depositsAtNow(k)` computes the value from the planet; the cache only avoids the repeat.
- The cache is dropped when `_depKey` changes: every 25 years, or every 10,000 years in deep time. `_depKey` was 61 in every run.
- The inspector fills the cache for the selected cell: `ui.js:377` calls `planet.depositsAt(k)` when it writes the cell report. This file is byte-identical on main and on the candidate, and so is `sim.js` (`git diff --stat 4dc39a8 eb938df -- sim.js view.js ui.js` shows only `view.js`, 12 insertions and 5 deletions).
- The cache is part of the save picture, so a filled entry changes the saved bytes and the world digest. The loader restores it with its gaps, so a world loaded from a save taken before the inspection has the gap back.

## 6. Classification

The changed field is a **cache**. It is filled by an inspection, its value is recomputed from the planet, and it is dropped when the rock changes. It is not simulation state, and its value is the same on both builds for the same cell.

- **Not candidate-only.** The same cell, camera and tap produce the same fill and the same world digest `ffac50d1fbc94c88` on main and on the candidate.
- **Row used:** "only non-authoritative metadata or cache differs → document the mechanism" (section 5).
- **Also pre-existing:** the mechanism is in `sim.js` and `ui.js`, both unchanged between the builds. It is a save-identity artefact that has been in the product since build 85.

Classification for the merge: **not an integration blocker**. No product change is proposed or made.

## 7. Severity

- **What it is:** one lazily filled cache entry inside the saved planet record; a gap becomes a six-key deposits record for the inspected cell.
- **What it affects:** the world digest, and therefore the saved bytes of a game that has been inspected. It affects purity proofs and save-identity comparisons that read the save picture after a selection, which is exactly the S-10 Place path.
- **Does it change any future simulation outcome:** no evidence that it does. The cache is derived (`depositsAtNow`), the invalidation key covers it (`_depKey`), the loaded world restores gaps as gaps, and the only differing path is the cache entry. No step ran, and the RNG, settings, bank and year did not move. The same tap gives the same digest on both builds, so the loaded world is the same on both.

## 8. Correction to D301

D301-F2 said the tap changed "the watched body's saved `planet` and `roamer` records", with "no planet field difference". The field is now named: it is `_depC[k]`, filled by the inspector. The D301 statement was true at the level it checked (top-level children of the record) and incomplete; this document replaces it.

D301-F1 stands: the first read needs a wait of at least 1.5 s after the restore, and two equal reads confirm it. All 24 taps and 5 no-tap pairs in this document passed that check.

## 9. Coverage limits

- The same-cell test used a camera set from the page, not a pan by the player. The tap itself was a normal map tap.
- Two cells were tested cell-for-cell (65, 24 and 65, 20). The other ten taps were the screen-point sweep, where the builds inspected different cells.
- The cache fill was not studied for a cell with a non-zero deposit. All four filled records held zeros.

## 10. Reproduce

```
N=/c/Users/Brendan/AppData/Local/Temp/noderun/node-v22.13.0-win-x64/node.exe
NODE_PATH=<nm> "$N" probe.js <worktree-root> <label> <ls-authority.js> <points> <quiet-pairs>
```

The probes are throw-away files. They are not committed.
