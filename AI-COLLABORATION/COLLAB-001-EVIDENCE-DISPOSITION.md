# COLLAB-001 — M1 visual evidence: deposit record and outstanding limitations

**Date:** 2026-12-01
**Deposit commit:** `d1b2331` — cherry-pick on `main` of the approved evidence commit
`147fc3b4f5604b431e5d0a09e5fa2b236e3b1031` (branch `codex/collab-001-m1-evidence`)
**Excluded:** `447311fffe8a3a1c0f9d566e831c10547c0a0311` ("Create debug.log") — not an ancestor of the approved commit
and not present in this repository
**Frozen implementation:** `2caed7592d12c417c87a0affb346bd037c8e2f56` (unchanged; production files still identical to it)
**Status:** **deposited.** The artifacts now exist in the repository. Several required raw records still do not — §5 —
and nothing here is an approved exception.

---

## 1. What was imported, and what this agent verified

The earlier attempt to archive this bundle failed because the checkpoint was supplied as a Windows path no agent here
can reach (that history is kept in §6). It arrived this time through the repository, as an approved commit, and was
replayed onto the canonical branch on its own — **not** as a branch merge, so the excluded `debug.log` commit could
not travel with it.

Verified at the deposit commit, by inspection and by reading the bytes:

| Check | Result |
|---|---|
| Cherry-pick applied without conflict | **yes** — author preserved (`JexBrobeck`), message preserved |
| PERF-002 corrections still on the branch | **yes** — `7fc46f4` is an ancestor |
| `447311f` reachable from `main` | **no** |
| `debug.log` staged anywhere | **no** |
| Production files identical to `2caed75` | **yes** (`git diff --quiet 2caed75 -- . ':(exclude)AI-COLLABORATION'`) |
| PNG files | **13 of 13 valid** PNG, headers and dimensions read |
| `D5-rendered-frame.json` | parses; keys `focus, tier, structural, ecology, animals, agents, hidden, win, frame`; 379,512 bytes |
| Files named in `MANIFEST.md` | all present |

### 1.1 Inventory

| File | Item | Pixels | Note |
|---|---|---|---|
| `COLLAB-001-M1-2caed75-CHECKPOINT.md` | Checkpoint | — | Unmodified, as approved |
| `MANIFEST.md` | Manifest | — | Device, viewport, procedure and per-file status |
| `README.md` | Folder rules and statuses | — | The deposit's own status table (§2) |
| `C1-high.png`, `C1-low.png` | C1 model sheet | 2400×2400 | 12 forms, 24 calls, 2,582 / 2,494 triangles |
| `desktop-D1-globe.png` | D1 | 2800×1700 | 1400×850 at DPR 2 |
| `desktop-D2-descent.png` | D2 | 2800×1700 | — |
| `desktop-D3-tile.png` | D3 | 2800×1700 | — |
| `D5-animals-close.png` | D5 | 2800×1700 | **partial** pixel anatomy — see §5 |
| `D5-rendered-frame.json` | D5 diagnostic | — | 30 agents, 17 rendered, 13 cropped, 224 instances |
| `D6-second-biome.png` | D6 | 2800×1700 | biome 8 → distinct land biome 15 |
| `desktop-D8-climbout.png` | D8 | 2800×1700 | — |
| `phone-D2-descent.png`, `phone-D3-tile.png` | M3 / M1 phone | 800×1700 | **viewport emulation**, not physical hardware |
| `M2-mobile-organism-FAILED-M2-organisms-phone.png` | M2 | 800×1700 | **failure, retained** — §3 |
| `surface-1400.png`, `surface-400.png` | Browser gate | 2800×1700 / 800×1700 | `v_3d_surface.js` 26/26 at each size |

Captures are device-pixel images: 2800×1700 for a 1400×850 viewport and 800×1700 for 400×850, i.e. DPR 2 throughout.

### 1.2 The checkpoint's own reported results

Reproduced from `COLLAB-001-M1-2caed75-CHECKPOINT.md` **as the campaign reported them**. They are not independently
executed here — no browser could run in this environment (§7) — and they are not this agent's verdict:

- Regression: 36/40 suites, 697 checks passed, 4 failed; unchanged reference mismatches `t_herds`, `t_knowhow`,
  `t_towns` (expected `1738def7c7ddf5d5`, actual `58b00dc47b11db82`); `knockouts` produced no result line after
  1066.4 s and is preserved as an environmental/tooling disposition, **not** a confirmed model regression.
- Focused seven-suite subset: 175/175. Rendered-frame diagnostics: 43/43. Browser surface gates: 26/26 at both sizes.
- PERF-001 matrix, three 10 s samples per condition, Intel UHD Graphics 630 / ANGLE D3D11 / Chrome 158:

  | Condition | R1 p99 | R2 p99 | R3 p99 |
  |---|---:|---:|---:|
  | 2D paused | 17.5 ms | 17.0 ms | 17.1 ms |
  | 3D paused | 17.5 ms | 17.2 ms | 17.3 ms |
  | 2D playing | 100.5 ms | 100.2 ms | 100.1 ms |
  | 3D playing | 33.4 ms | 17.1 ms | 33.5 ms |

The matrix is **evidence for the auditor**, not acceptance. Whether any row satisfies M1's `p99 ≤ 33 ms` standing
criterion is a judgement for the acceptance review, made against the criteria as written — not against a restatement
in this document, and not by this agent. Note that these are single-condition 10 s samples from a different harness
than the PERF-002 tools, which remain unexecuted (§7).

---

## 2. The four statuses

Unchanged from the auditor's disposition, and now backed by files that exist in this repository. Presence is verified;
**adequacy is not judged here** — that remains the auditor's call.

| Item | Status | File(s) present | What the status still means |
|---|---|---|---|
| **D4** | **Partial** | none standalone; `D5-animals-close.png` is related but not a substitute | No qualifying standalone plant/fungus close-up was obtained with existing controls. Partial is not a pass |
| **D6** | **Captured** | `D6-second-biome.png` | A capture exists (biome 8 → biome 15). "Captured" says a file exists, not that it is adequate |
| **D7** | **Unavailable under tested conditions** | none | No authentic night state was manufactured. This is a measurement result about those conditions, **not a waiver**, and it remains outstanding for any condition not yet tested |
| **M2** | **Visual evidence failure** | `M2-mobile-organism-FAILED-M2-organisms-phone.png` | Retained as evidence of composition and usability limitations. Not discarded, not replaced |

### 2.1 What these statuses still do not do

- **They do not modify any acceptance criterion.** M1's criteria, the triangle and call ceilings, the frame gate, the
  reference hashes and the save format are untouched.
- **They do not classify a limitation as an approved exception.** No exemption is granted, recorded or implied. An
  exception needs the director's explicit authorization and its own record.
- **They do not make M1 acceptable.** M1 acceptance stays withheld. D7 is outstanding. D4 is partial. D5 is partial.

---

## 3. The failed M2 capture

Deposited and preserved under a name that carries the failure with it:
`M2-mobile-organism-FAILED-M2-organisms-phone.png` (800×1700, DPR 2, 400×850 viewport emulation).

It is stored pixel-for-pixel as captured, with no crop, retouch, rescale or recompression. The manifest records what
it shows: the HUD, a notification and a tree obscure the organisms. It is evidence that the composition and usability
limitations are real at that viewport, which is why it is kept. A later successful capture is added **beside** it —
never in place of it — and no M2 or M6 citation may use a later success to argue this one did not happen.

---

## 4. Deposit integrity

Checked at `d1b2331`, and reproducible with the commands in §8:

1. Every PNG has the PNG signature and sane IHDR dimensions; none is truncated.
2. `D5-rendered-frame.json` parses as JSON and carries the frame record keys the manifest describes.
3. Every filename in `MANIFEST.md` exists in the folder, and no unlisted capture is presented as evidence.
4. The cherry-pick is the only change on the branch: the excluded commit is unreachable and `debug.log` is not tracked.
5. The frozen implementation is untouched and the PERF-002 tooling corrections are still in place.

---

## 5. Outstanding limitations — none of these are closed by the deposit

| Limitation | State |
|---|---|
| **Raw benchmark records** | **Missing.** The three completed matrices were emitted to a transcript, not written as harness output files. They are not reconstructed here. The table in §1.2 is a transcript transcription, and is labelled as such |
| **Raw full-regression output** | **Missing** as a standalone file. The runner table was emitted to a transcript only. The checkpoint's disposition is the record |
| **Knockout raw process output** | **Missing** as a standalone file; the no-result-line failure is retained in the checkpoint rather than recreated |
| **D4** | Partial; no qualifying standalone capture |
| **D5** | Partial pixel anatomy — the camera cannot isolate all four feet in the deposited capture |
| **D7** | Unavailable under tested conditions; must not be staged by mutating world state |
| **Physical mobile hardware** | Unverified. All phone captures are desktop-Chrome viewport emulation |
| **Failed external utilities** | `codex-perf-matrix-r3.js` and `codex-trace.js` remain in an external `C:\tmp` folder, are not deposited, and failed on Node syntax. They are **audit-tool failures, not measurements**, and are not presented as either |
| **Independent browser trace** | Awaiting a reviewed standalone utility. The PERF-002 tools are that utility and are **still unexecuted against a browser** (§7) |

Because the raw records are absent, no benchmark or regression number in this repository can be re-derived from what
is stored here. That gap is the deposit's, and it stays visible.

---

## 6. History of this record

The first attempt at this archive failed for a reason worth keeping: the bundle was reachable only as a Windows path
(`C:\Users\Brendan\AppData\Local\spore2-audit-deps\evidence\`), and this environment has no access to it — no `/mnt/c`,
no such path, and nothing on the remote at the time. That was recorded as a limitation rather than reconstructed from
memory, and the record of the absence was committed (`89619e2`) so that "not archived yet" could not later read as
"nothing to archive".

The deposit path turned out to be the repository, not the filesystem. The approved commit was cherry-picked, and this
document now records the presence instead of the absence. The limitation history is kept because the same constraint
still governs anything not deposited: **if a file is not in this folder, this environment cannot obtain it.**

---

## 7. What remains unverified, stated plainly

- **No PERF-002 tool has run against a browser from this environment.** Chromium will not start here (24 missing shared
  libraries, no root). The controlled memory lifecycle, transition timing and profiling that the checkpoint lists as
  pending are therefore still pending; the tools exist, are syntax-checked and are mock-verified, and that is all.
- The v_bench-style numbers in §1.2 come from the campaign's own harness on the campaign's machine. They are attributed,
  not reproduced.
- No image in this deposit was inspected for visual adequacy by this agent. Validity of the file is not adequacy of the
  evidence.

---

## 8. Reproducing these checks

```bash
git log -1 --format='%H %an %s'                     # the deposit commit
git merge-base --is-ancestor 7fc46f4 HEAD           # PERF-002 corrections present
git merge-base --is-ancestor 447311f HEAD || echo "excluded commit absent"
git ls-files | grep -i debug.log || echo "no debug.log"
git diff --quiet 2caed75 HEAD -- . ':(exclude)AI-COLLABORATION' && echo "production matches frozen"
node -e 'const fs=require("fs");for(const f of fs.readdirSync("AI-COLLABORATION/renders/collab-001-m1-2caed75"))if(f.endsWith(".png")){const b=fs.readFileSync("AI-COLLABORATION/renders/collab-001-m1-2caed75/"+f);if(b.slice(0,8).toString("hex")!=="89504e470d0a1a0a")throw f;console.log(f,b.readUInt32BE(16)+"x"+b.readUInt32BE(20))}'
```

**End of record. Deposit successful; every outstanding limitation preserved; no acceptance change, no exception, no
implementation authority.**
