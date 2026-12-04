# integrate-d138 Windows evidence checkpoint

The tested source is clean against `dda1d64cf5f2f0980b159f6f935f1930f86df761`. No product or existing test edits. Windows x64 Node 24.23.0, Acorn 8.19.0, Playwright 1.65.1, Chrome 158.0.8127.89. The canonical command is `node tests/run.js --full --pages`. The page-only pass uses the runner's full registry from the same pin. Its supplementary desktop selection exercises the page suites without a built-in desktop registration at 1400×850. The default phone width is 400×850. The full model-and-page run and the expanded browser pass are still in progress at this checkpoint.

## Post-merge target cases

- **PASS** WATCH-PURITY 5/5 at phone and desktop, base SAVE-SAFETY 12/12 at both widths, desktop recovery 9/9. The post-merge gate-record end-to-end suite passed 5/5.
- **FAIL** One targeted phone recovery run returned 8/9. Exact assertion: `Staged bytes retain the isolated pre-mutation snapshot — captured 97912df27fab645d, staged 150fde2604d4bcf1`. A subsequent phone run in the wider page sweep returned 9/9. Both outputs are retained. The first failure remains a recorded failure.
- **FAIL** `t_gate_runtime_controls` returned 14 PASS and 8 FAIL. Every exact assertion line is in `gate-runtime-controls-raw.log`. Source inspection shows its temporary child fixture omits `gate-record.js`, now required by its copied runner.
- **ENV-MISMATCH** The qualified exact-world checks are Linux-only. `t_gate_runtime` returned 7 passed, 0 failed and two skipped qualified assertions here.
- **INCOMPLETE** The sandboxed page sweep reported EPERM writing existing `C:/tmp` outputs. See the raw log. The direct environment recheck is separate. The initial sweep also recorded a 30-second click timeout in `v_editor`.

## SAVE-SAFETY limits

The measurement used the larger S2W fixture, `realms.s2w.txt` (2,226,964 file bytes versus 1,960,460 for ancient). The same large fixture was both the current and incoming world, with a distinct marker for the current one. Chrome phone emulation ran at 400×850, DPR 2, CPU throttle 4×. A duration from confirmation click to the import panel closing excludes preview. A separate duration for the complete protected-slot load includes IndexedDB read, decode, verify and restore. All 10 imports and restores matched their expected markers, and all 10 restored hashes matched. Confirmation median 3,108.4 ms, max 12,360.2 ms. Protected restore median 1,222.85 ms, max 2,637.6 ms. Other qualification processes were active on the host. These are headless Chrome measurements with that contention and do not establish physical phone latency.

Two tabs shared one origin, browser storage partition and profile. A's stage read was held after the real IndexedDB read and before verification resumed. B saved its ancient world to slot 1 and autosave while A's hold was active. Both writes returned true and both initially stored B's fingerprint. After A finished importing, both tabs still saw B's slot 1 and A's protected pre-import recovery. Shared autosave was replaced by A's imported world on the normal follow-up save. B's live world stayed at its own fingerprint. The deliberate interleaving covered a manual and an automatic save. It did not cover simultaneous dual imports. No page errors were reported by the measurement driver.

`save-measurements.json` contains every sample, fixture hashes and the exact two-tab store observations. The driver lives alongside it.
