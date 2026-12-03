# CODEX-004 handoff — the exact R3 measurement and capture harnesses

**Purpose.** Codex has first measurement priority for baseline attribution, runner qualification and independent
performance investigation. This branch publishes the harnesses that produced the R3 evidence, byte for byte, with their
configuration and provenance, so the measurements can be repeated or challenged without reconstructing them.

**These files are not edits.** They are the originals from the R3 working set, copied without modification. No R4 code is
included, and nothing here was rewritten for the handoff.

## Files

| file | bytes | SHA-256 |
|---|---:|---|
| `measure.mjs` | 7392 | `d78dc4aaeb282085e45e754fcaee8fafc78877b978a7a45a1be7ee30a93adb99` |
| `capture.mjs` | 5831 | `7624a970b3c6b12ce95d2c29f19a745aed90c79d362e5d10f9c90b9f54a76f58` |
| `run-measurements.sh` | 1384 | `01eb89f76e0c7ddbf0de854ec09d8b5313ea4399e17c00fd6e32fae31d7c74a2` |
| `run-heavy.sh` | 1433 | `a7cacc74a2b13d205755baf9b338acbf39c031f923f4a5b814e72c6028760105` |

`SHA256SUMS` holds the same digests. Verify with:

```bash
cd AI-COLLABORATION/handoff/CODEX-004-R3-HARNESS && sha256sum -c SHA256SUMS
```

## Provenance

- **Source paths:** `.tools/pw/measure.mjs` (mtime 2026-12-02 16:26), `.tools/pw/capture.mjs` (16:17),
  `.tools/run-measurements.sh` (16:16), `.tools/run-heavy.sh` (16:26), in the R3 working folder.
- **Copied:** 2026-12-03, unchanged; the copies were checked against the originals with `cmp` before commit.
- **They produced:** `measurements/{r2,r3,r2-heavy,r3-heavy,r3-unbounded}.json` and `visual/setA`, `visual/setB`
  recorded in `AI-COLLABORATION/renders/aod-002/wp03-r3/README.md` (§3–§6, §8). Those raw files remain outside the
  repository and were not altered by R4.
- **Code under test:** R3 branch `81e09358ea9acc7e5ddfe619ad2a3bcb1deba060`; baseline `15906d9d` (`R2-baseline`
  worktree); main `5011a3cd`.
- **Not touched by R4:** branch `wp-03c-r4` (`8e5c3897be54ff372627a2713055876926bcd64a`) does not modify `.tools/pw/`.
  The R4 capture harness is a separate file (`tools/fauna-evidence/capture.mjs`) and must not be substituted here.

## Runtime configuration (fixed by ENV-001 Part B)

| item | value |
|---|---|
| host | Windows, x64, Git Bash |
| Node | `v24.23.0` at `.tools/node-v24.23.0-win-x64/node.exe` (a `v24.22.1` binary was also used for the digest test) |
| Playwright | `1.65.1` at `.tools/pw/node_modules`, via `NODE_PATH` |
| browser | native Chrome, `channel: 'chrome'` |
| launch args | `--use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist --disable-gpu-driver-bug-workarounds` |
| renderer observed | `ANGLE (Intel, Intel(R) UHD Graphics 630 (0x00003E92) Direct3D11 vs_5_0 ps_5_0, D3D11)` |
| viewport | 1400 × 850, `deviceScaleFactor: 1` |
| CPU throttle | none |
| rAF substitution | none |
| query | `?bench&site=<scene>&fauna=1` plus `--extra` verbatim |
| scenes | `forest,grass,fungus,mixed` |
| repeats | 3 |

## Exact invocations

From the R3 record §8:

```bash
node tests/run.js --only t_herds,t_knowhow,t_towns     # on R2-baseline @15906d9d
node spike2/procedural/wp03c-r3.test.mjs                # 17 passed
node tests/t_aod_fauna_live.js                          # 22 passed
node .tools/pw/measure.mjs --root R2-baseline --label R2 --scenes forest,grass,fungus,mixed --repeats 3
node .tools/pw/measure.mjs --root R3-fauna    --label R3 --scenes forest,grass,fungus,mixed --repeats 3
node .tools/pw/capture.mjs --root R3-fauna --out visual/setA --set A
node .tools/pw/capture.mjs --root R3-fauna --out visual/setB --set B
```

Work-limited runs (`run-heavy.sh`):

```bash
measure.mjs --root R2-baseline --label R2h --scenes forest,grass --repeats 3 --extra '&faunaAnim=400'
measure.mjs --root R3-fauna    --label R3h --scenes forest,grass --repeats 3 --extra '&faunaAnim=400'
measure.mjs --root R3-fauna    --label R3u --scenes forest,grass --repeats 3 --extra '&faunaAnim=400&faunaMatrices=100000'
```

`run-measurements.sh` additionally waits for the R2 model gate PID to exit before starting, so the gate and the browser
never share the CPU. Preserve that sequencing.

## Behaviour notes for the next operator

1. **Hardware check.** `measure.mjs` reads `WEBGL_debug_renderer_info` per run and sets `hardware: false` with a
   `REFUSED AS A HARDWARE NUMBER` note if the string matches SwiftShader/llvmpipe. It still writes the file — the
   consumer must check `hardware: true` and the `renderers` array, not just exit status.
2. **Launch fallback.** If `channel: 'chrome'` fails, `measure.mjs` falls back to packaged Chromium and records
   `browser.launched` and `browser.fallbackReason`. A run without `channel:chrome` is not the qualified configuration.
3. **`capture.mjs` has no renderer gate** and does not record which browser was launched in its sidecars; check the host
   separately before treating its images as hardware-rendered.
4. **`capture.mjs` Set A is the R3 fixture**, using `?faunaPlan=quadruped|fish|worm|flyer`. On R3 the `fish` and `worm`
   strings were not admitted and those two frames show no animal; the R4 branch replaced fixtures with validated
   `?faunaFixture=` descriptors. Use the R4 harness for R4 images; this one is preserved to reproduce the R3 failure.
5. **Set B** takes ordinary first-person frames (`__live.advance`), never the inspection camera, so a Set B image
   cannot be evidence of a framed close-up.
6. **Bench mode.** `measure.mjs` waits for `window.__liveBench.steps >= 150` with a 240 s page timeout; the harness
   exits non-zero only through the shell's status, so check `runs[].ok` and `renderers` in the JSON.
7. Both scripts serve from `--root` on a loopback port and write only to `--out`; they do not modify the game tree.

## Host release

As of 2026-12-03 this workspace has **no running Node process and no Playwright browser**. The R4 capture chain and the
fauna source suites have finished; only the user's own Chrome profile is open. R4 intensive qualification is paused and
will not resume until Codex reports release of the host.
