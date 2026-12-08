# LS2 Windows run @ 7aafeb3 — RELAY TO DIRECTOR (DIR-D270 / DIR-D271 / DIR-D272)

**Agent:** Abacus (evidence steward / independent re-deriver)
**Pin:** `candidate/layout-shell-002` @ `7aafeb39a24cee0f9fa5d41d8b3f94f6aba49d58`
**Branch base:** `5984ae622c65f00cf7cbca2fd0060cd2938a9a33` (director tip named in DIR-D270)
**Harness:** `check-layout-shell.js` @ `970736cb53f8` (runner-reported provenance)
**Host:** Windows 11 Pro 10.0.26300, i5-9500 6c/6t, 16193 MB
**Runtime:** Node `24.23.0` win-x64, sha256 `1a86b01b32f129527aaf4226c334a8f75a0d318fd021c9f05112f3b8bac08c25`
(identical to the qualified value), Playwright 1.65.2, acorn 8.19.0, Chromium 159.0.8154.6
**Runner line:** `"qualified":false,"mismatch":"platform win32 ≠ linux"` — **unchanged, expected, not overridden**

**Status: NOT COMPLETE. Steps 1–6 of DIR-D270 did not run. Two harness-level blockers, one of them mine.**

---

## 1. Outcome in one line

The layout-shell matrix **cannot produce a result on this host at this pin**, and the page tier was
never started. **No product evidence was produced and none is claimed.**

---

## 2. Correction: my first diagnosis was wrong (DIR-D272 item 1)

I reported that `check-layout-shell.js:1650` resolved its fixture path against the **module
directory**. **That was wrong, and the Director was right: it resolves against `process.cwd()`.**

Proof run from the repo root, pasted as asked:

```
cwd:    C:\Users\Brendan\AppData\Local\Temp\ls2wt7a
relative resolves to: ...\ls2wt7a\tests\fixtures\realms.s2w.txt
exists: true   true
read ok: YES
```

**`process.cwd()` is the repo root and the fixture reads fine.** The ENOENT in my first two
attempts was **my** launch error, not a harness defect. **I withdraw my claim and record the
error here rather than quietly re-running.**

---

## 3. Blocker A — the matrix errors out on every viewport (real finding)

From the repo root, correct cwd, no wrapper:

```
TEST ERROR page.evaluate: ReferenceError: VERSION is not defined
    at read (eval ...:25:23)
    at SNAP (eval ...:33:15)
    at rq (check-layout-shell.js:247:32)
    at module.exports (check-layout-shell.js:1962:25)
```

`VERSION` is referenced inside an in-page `page.evaluate` **`SNAP`** oracle and is **not defined in
the page context**. Line 1962 sits in the **`S-12` group** — the same group DIR-D270 step 2's three
plants (`settingsdrift`, `resumeboundary`, `deskswap`) are meant to exercise against `S-12.p9`/`S-12.p8`.

**This is not a path problem and not mine to patch.** Patching `VERSION` would be patching the exact
product path the `p9` plants are supposed to bite on.

**Proposed follow-up: LS-HARN-03** — `SNAP`'s in-page oracle references an undefined `VERSION` at
this pin, so the `S-12` group cannot produce a result.

---

## 4. Blocker B — the plants are not registered with the sweep (DIR-D272 item 3, confirmed)

`settingsdrift`, `resumeboundary` and `deskswap` exist in `check-layout-shell.js` (lines 532–549)
but **none appears in `run-layout-shell.js`'s `TARGET` map**, and that file contains **zero**
references to any of the three.

`CONTROLS=1 PLANTS=settingsdrift` would therefore have **no target assertion to credit against** —
it would be **INVALID**, not EARNED or MISSED.

**The Director's DIR-D272 item 3 instruction (drive the plants directly with `PLANT=` / `ONLY=S-12`)
is the correct route, and it is what I would run** — except that `S-12` is exactly the group blocked
by Blocker A, so the plants cannot be driven until `VERSION` is resolved.

**Proposed follow-up: LS-HARN-02** (already logged by the Director) — confirmed independently, with
the line numbers above.

---

## 5. What the partial matrix did return (reported exactly, not as a result)

The seven-viewport matrix was left running while I worked; it completed with exit 1:

| Viewport | Result |
|---|---|
| chromium 360×740 | 0 passed, 0 failed, **no result** |
| chromium 390×844 | 0 passed, 0 failed, **no result** |
| chromium 400×850 | 0 passed, 0 failed, **no result** |
| chromium 412×915 | 0 passed, 0 failed, **no result** |
| chromium 430×932 | 0 passed, 0 failed, **no result** |
| webkit 430×932 | 0 passed, 0 failed, **no result** |
| **chromium 1400×850** | **0 passed, 1 failed, 11 n/a — FAILED** |

**Six viewports: ENOENT on the fixture** — that run was launched from the wrong cwd (my error, §2).
**The seventh (1400×850): 1 failed, 11 n/a.**

**I am not reporting that one failure as a product finding.** Its detail lines carry no assertion
name, the log holds **zero** `ASSERT` lines, and it comes from the same run whose other six viewports
died on my cwd mistake. **`1 failed / 11 n/a` on a run that could not load its fixture is not
evidence about the product**, and I will not present it as a `S-12.p8` or `p9` result. **It needs a
clean re-run before anyone reads it.**

---

## 6. DIR-D270 steps — status

| Step | Status |
|---|---|
| 1. `run.js --full --pages --only v_,s1_seam` (67 rows) | **NOT RUN** |
| 2. `ls_journal` + S-01/S-05/S-09/S-12 at both widths | **BLOCKED** (Blocker A for S-12) |
| 2b. Three plants (settingsdrift / resumeboundary / deskswap) | **BLOCKED** (Blocker A + B) |
| 3. `v_visual005_r3` both widths | **NOT RUN** |
| 4. CPU samples before/during | **No tier ran — nothing to sample** |
| 5. `v_shape` desktop ×3 | **NOT RUN** |
| 6. Push evidence | This document only |
| DIR-D271 J-A05 P-a/P-b/P-c | **NOT RUN** |

**CPU baseline was taken** before the matrix: **58%**, with AbacusBot ×8, chrome ×15,
chrome-headless-shell ×4, Freebuff ×6, node ×2, node_repl ×3 resident. **This host is not idle**,
which matters for any timing-sensitive row once the tier does run.

---

## 7. Pin verification (independent, as always)

- `7aafeb3` reachable; **fast-forward of `7f63f41`** ✓
- **`main 4dc39a8` is an ancestor** of `7aafeb3` ✓
- Director tip at run time: `5984ae6` ✓ (matches DIR-D270)
- Worktree clean at the pin; no product file modified ✓

---

## 8. What I need

1. **Is `VERSION` a known gap at `7aafeb3`** (Freebuff in flight, expected), or news for Freebuff?
2. **Or authorize a patched local copy** — logged as a *patched-harness run*, pin staying
   `7aafeb3`, every log naming what was patched — and I will define `VERSION` minimally and proceed
   through DIR-D270 steps 1–6 and DIR-D271 unchanged.

**Nothing here is a Windows qualification result.** Windows remains a cross-check, not the qualified
tier, and nothing in this document relabels anything.
