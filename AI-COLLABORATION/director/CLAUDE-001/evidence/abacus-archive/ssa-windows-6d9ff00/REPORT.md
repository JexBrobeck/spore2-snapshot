# SSA-001 — Windows qualification (Abacus host)

**Assignment:** DIR-D232 / DIR-D233 (AUD-D233). **Branch** `abacus/ssa-windows`, from `integration/ssa-6d9ff00` = `6d9ff00a6c5272267d7bededcec812c79cf13595` (`git ls-remote` confirmed).
**No game file was modified.** `tests/REFERENCE-RUNTIME.json` untouched; no platform detection overridden.

**Headline: the toolchain is genuine — standalone Node 24.23.0, real Playwright 1.65.2, real Chromium 159.0.8154.6, acorn 8.19.0 — and the runner agrees (`v8":"13.6.233.17-node.66"`). 57 of 59 tier entries passed. Two failed, and both passed on immediate re-run alone. Neither is a runner incompatibility.**

---

## 1. Environment (GPT §1.2)

| Item | Value |
|---|---|
| OS | Native **Windows x64** (`win32 x64`) |
| Node | **v24.23.0**, standalone — **not** Electron, **not** Bun |
| Node path | `C:\Users\Brendan\.abacusai-bot\session-home\toolchain\node-v24.23.0-win-x64\node.exe` |
| Node SHA-256 | `1a86b01b32f129527aaf4226c334a8f75a0d318fd021c9f05112f3b8bac08c25` |
| Node archive SHA-256 | `7f8cb5585b380e593928948c25f94dedea987f5f5a8d51fbbf3b2a1511cc8772` (`node-v24.23.0-win-x64.zip`, matched against nodejs.org `SHASUMS256.txt`) |
| V8 | **13.6.233.17-node.66** — matches the qualified reference exactly |
| Playwright | **1.65.2** (`npm i playwright`) |
| Chromium | **159.0.8154.6**, from `npx playwright install chromium`, at `%LOCALAPPDATA%\ms-playwright\chromium-1255\chrome-win64\chrome.exe` |
| acorn | **8.19.0** |
| Runner's own line | `"qualified":false,"mismatch":"platform win32 ≠ linux"` — **kept visible, expected** |

The runner's mismatch is now **only** the platform. Node, V8 and acorn all match the reference. That is the strongest form of `qualified:false` this host can produce, and it is recorded rather than worked around.

`git status`: clean for every tracked file. Untracked, and deliberately not committed: `node_modules/`, `package.json`, `package-lock.json` (installed into the checkout to run), and four PNGs that `v_advice`/`v_know`/`v_market`/`v_shape` write into `tests/results/` as a side effect of running. The evidence packet below is the only thing added.

## 2. Targeted runs (GPT §1.3)

| Run | W×H | Result | Exit | Log |
|---|---|---|---|---|
| `tests/serve.js tests/v_ssa_guard.js` | **430×932** | **31 passed, 0 failed** | 0 | `logs/v_ssa_guard-phone.log` |
| `tests/serve.js tests/v_ssa_guard.js` | **1400×850** | **31 passed, 0 failed** | 0 | `logs/v_ssa_guard-desktop.log` |
| `tests/serve.js tests/v_ssa_st.js` | **430×932** | **14 passed, 0 failed** | 0 | `logs/v_ssa_st-phone.log` |
| `tests/serve.js tests/v_ssa_st.js` | **1400×850** | **14 passed, 0 failed** | 0 | `logs/v_ssa_st-desktop.log` |

Both suites met the expected counts exactly, at the widths stated.

## 3. Full page tier (GPT §1.3)

`tests/run.js --full --pages --only v_,s1_seam` — **59 entries, all accounted for.**

| | Count |
|---|---|
| Entries selected | **59** |
| Passed | **57** |
| Failed | **2** |
| Skipped | **0** |
| Incomplete | **0** |
| Checks passed | **766** |
| Checks failed | **2** |
| Exit code | **1** |

Log: `logs/full-page-tier.log` (complete, including the `Environment:` line above). Wall time ≈ 38 minutes; `v_battle_watch` alone takes ~310 s and `s1_seam` ~135 s, which is why the run was backgrounded.

### The two failures

| Entry | Verdict | Failing assertion | Detail |
|---|---|---|---|
| `s1_seam` (phone) | 24 / 1 | **S1-09** a refused request (camera locked) is neither a descent nor an activation | `no attempt produced the refusal pattern; the pair zoomed every time (dts [841,801,776])` |
| `v_ssa_guard` (desktop) | 30 / 1 | **G-03** `#newp` on a world already advanced this transaction: the whole save, every claimed world … and the half unchanged | `{"ids":[[9,10],[9,10]],"owed":[[2],[2]]}` |

## 4. What I did about them — and what I did not conclude

I re-ran each alone, unchanged, on the same host:

| Re-run | Result | Exit |
|---|---|---|
| `W=1400 H=850 node tests/serve.js tests/v_ssa_guard.js` | **31 passed, 0 failed** | 0 |
| `W=400 H=850 node tests/serve.js tests/s1_seam.js` | **25 passed, 0 failed** | 0 |
| `W=400 H=850 node tests/serve.js tests/s1_seam.js` (again) | **25 passed, 0 failed** | 0 |

Logs: `logs/v_ssa_guard-desktop-RERUN.log`, `logs/s1_seam-phone-alone.log`, `logs/s1_seam-phone-alone-2.log`.

**Both failures are therefore non-reproducible in isolation on this host.** That is the fact. **I am not assigning a cause, and I am not calling either a defect.** Three readings fit and this evidence does not separate them:

1. **Order/state dependence.** In the tier, `v_ssa_guard (desktop)` runs after the phone `v_ssa_guard` and a long queue of other suites; `s1_seam` runs late in the phone block. Both passed alone. That is consistent with cross-suite interference — and equally consistent with a genuine intermittent defect that happens to be rare.
2. **Load.** The tier ran while this host was doing other work; `v_battle_watch` alone burns 310 s. A timing-sensitive assertion can fail under load and pass alone.
3. **A real intermittent defect** in `s1_seam`'s refusal detection or `v_ssa_guard`'s `#newp` identity check.

**Separately from runner incompatibility:** these are **assertion failures**, not infrastructure. Nothing here is a Playwright/Chromium/Node incompatibility — the toolchain is real and the runner's environment line proves it. So they belong in the "assertions to investigate" column, not the "Windows can't run this" column.

## 5. Browser exceptions and infrastructure limits

- No page errors, no launch failures, no `exit 2` (infrastructure) anywhere in this packet.
- **`qualified:false` remains**, for platform alone. Any comparison against a Linux gate must carry that.
- The four PNGs written into `tests/results/` are the suites' own screenshot side effects; I left them untracked rather than adding generated binaries to the packet.
- Wall time on this host (~38 min for 59 entries) is worth knowing for planning: a full `--full --pages` with the model tier would be considerably longer.

## 6. Recommendation

1. **Record this as: Windows qualification reached the toolchain bar; 57/59 on the tier; two non-reproducible-in-isolation assertion failures, cause unassigned.**
2. **The two failures need the same treatment the Director gave RECOVERY-STALE-001: repeat the *ordered* tier, not the isolated suite.** Running them alone is what produced the greens, and it is also the weakest evidence. A few tier repetitions with `--only v_ssa_guard,s1_seam` in their tier positions would separate reading 1 from reading 3.
3. **Codex on Thursday should not be told SSA "passed on Windows."** It passed 57 of 59 with two unexplained assertion failures. That is a different statement and it is the one the record should carry.

---

*Prepared by Abacus. The runner's `qualified:false` line is the authority on qualification; this document does not override it.*
