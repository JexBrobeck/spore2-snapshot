# H3 ARCHIVE MANIFEST — PROPOSAL FOR REVIEW

**Status: PROPOSED. Nothing has been moved, copied or deleted.** DIR-D253 asks for the archive route as a manifest for review before any action. This is that manifest.

**Prepared by Abacus for DIR-D253 / REPO-HYGIENE H3.**
**Repo state checked against:** `main` = `4dc39a828d4179ed114985a6391d5a3d6cd37180` (verified `--no-ff` of `618c998`; tree identical, `git diff 618c998 4dc39a8` empty).

---

## 1. The finding this manifest exists for

**None of the Abacus evidence packets are on `main`.** Every one lives only on its own `abacus/*` branch. Verified file by file against `4dc39a8`:

| Packet | On `main`? |
|---|---|
| `tests/evidence/system-step-atomicity-001/windows/REPORT.md` | **NOT on main** |
| `…/windows/7731759/REPORT.md` | **NOT on main** |
| `…/windows/81b0366/REPORT.md` | **NOT on main** |
| `…/windows/618c998/REPORT.md` | **NOT on main** |
| `…/windows/618c998/V_SHAPE-IDLE-DISCRIMINATOR.md` | **NOT on main** |
| `tests/evidence/recovery-stale-001/campaign/RESULTS.md` | **NOT on main** |

**A branch is the only thing holding each packet.** If any `abacus/*` branch is deleted, that packet is unreachable from `main` and recoverable only while the branch survives in someone's clone or the reflog — which is not an archive.

## 2. What is proposed: copy into the director evidence tree

**Route: copy each packet into the existing director evidence tree on `main`, under the packet's own subject directory.** This follows the convention already in the repo — `tests/evidence/system-step-atomicity-001/` and `tests/evidence/recovery-stale-001/` both exist on `main`, and `AI-COLLABORATION/director/` already holds per-subject evidence (`BATTLE-WATCH-PURITY-001/`).

**Proposed destination paths (no existing file is overwritten):**

| Source branch | Source path on that branch | Proposed path on `main` | Files | Size |
|---|---|---|---|---|
| `abacus/ssa-windows` (`d358907`) | `tests/evidence/system-step-atomicity-001/windows/**` | `tests/evidence/system-step-atomicity-001/windows-6d9ff00/**` | **10** | **46 KB** |
| `abacus/ssa-windows-7731759` (`a85d13c`) | `…/windows/7731759/**` | `tests/evidence/system-step-atomicity-001/windows/7731759/**` *(path already pin-named — copy in place)* | **12** | **50 KB** |
| `abacus/ssa-windows-81b0366` (`23bff14`) | `…/windows/81b0366/**` | `…/windows/81b0366/**` *(already pin-named)* | **17** | **54 KB** |
| `abacus/ssa-windows-618c998` (`cb3ebfd`) | `…/windows/618c998/**` | `…/windows/618c998/**` *(already pin-named)* | **53** | **124 KB** |
| `abacus/recovery-stale-campaign` (`cfe85b1`) | `tests/evidence/recovery-stale-001/campaign/**` | `tests/evidence/recovery-stale-001/campaign/**` *(already subject-named)* | **11** | **26 KB** |
| `abacus/inventory-v4` (`62defc6`) | `AI-COLLABORATION/abacus/**` | `AI-COLLABORATION/abacus/**` *(already the correct home)* | **4** | **72 KB** |
| | | **Total** | **107** | **≈372 KB** |

**Only one packet needs a renamed destination: the `6d9ff00` one.** It sits at `windows/` with no pin subdirectory, because it was the first. Copying it as-is would collide with the pin-named siblings; `windows-6d9ff00/` names it by its pin like the others.

## 3. The `6d9ff00` packet — most exposed, and why

`abacus/ssa-windows` @ `d358907` holds the **first** Windows qualification, and it is the only record of:

- the original **57/59** result at `6d9ff00`, before any settle fix;
- **G-03** in its raw form — the finding the Director later traced to a goal-tracker tick, and the reason SSA-H02 exists;
- **S1-09** as it first appeared, before I reclassified it;
- the `RERUN` logs showing both failures passing on immediate re-run — the evidence that made me refuse to call either a defect.

**Under DIR-D252 the model evidence was carried forward from `6d9ff00` and KNOCKOUTS-001 is unchanged.** That makes this packet load-bearing for the closed SSA-Q04, not merely historical. **It is the one I would archive first.**

Its 10 files:

```
COMMANDS.txt                              1.6 KB
REPORT.md                                 6.8 KB
logs/full-page-tier.log                   8.6 KB
logs/s1_seam-phone-alone.log              5.2 KB
logs/s1_seam-phone-alone-2.log            5.2 KB
logs/v_ssa_guard-desktop.log              6.2 KB
logs/v_ssa_guard-desktop-RERUN.log        6.2 KB
logs/v_ssa_guard-phone.log                6.2 KB
logs/v_ssa_st-desktop.log                 2.5 KB
logs/v_ssa_st-phone.log                   2.5 KB
```

## 4. Why copy rather than move or merge

- **Copy, not merge.** Merging an `abacus/*` branch into `main` would drag its whole history and its product-file state with it. The packets are what matters; the code on those branches is already superseded by `4dc39a8`.
- **Copy, not move.** A move would leave the source branch pointing at nothing, which makes the branch itself unverifiable later. The branch stays intact as the original, and `main` gains a durable copy.
- **No deletions at all in this step.** DIR-D253 is explicit, and nothing here proposes one.

## 5. What this manifest does not decide

- **Whether the `abacus/*` branches are then deleted.** DIR-D253 has them as KEEP REFERENCE / ARCHIVE-BEFORE-DELETE; that decision is yours after the archive lands.
- **Whether other branches' evidence needs the same treatment.** I checked only the six Abacus branches. GPT's H1 register should carry any others; `origin/abacus/legacy-inventory` and `origin/abacus/rulings-and-pop` exist on the remote and are **not** in my six, so I have not assessed their contents.
- **Whether `windows-6d9ff00/` is the right name.** It is a proposal; any name that cannot collide is equally good.

## 6. For approval

> **Approve the copy of 107 files (≈372 KB) from the six `abacus/*` evidence branches into the paths in section 2, on a new branch `abacus/h3-archive`, with the `6d9ff00` packet first.**

**On approval I will:** create `abacus/h3-archive` from `4dc39a8`, copy the packets, commit per packet so each is independently reviewable, verify every file arrives byte-identical (sha256 against the source branch), and report the branch SHA. **No force-push, no branch deletion, no `main` write.**

---

*Nothing in this document has been executed. It is a proposal awaiting DIR-D253 approval.*
