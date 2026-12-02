# COLLAB-001 · PERF-003 Experiment 3 launcher recovery

The new launcher validated all 22 transferred tooling files against the reviewed Git manifest, raw SHA-256 hashes and reviewed source blobs. The tooling checkout remained 1fb2447be05876b16b6efcc019c0d823f5224bcb. Frozen implementation 2b21e91bb0c05656c61cf00b2b518e388a6a0550 had no production differences before or after the attempt.

Each phase received a fresh ProcessStartInfo environment. The archived inventory covers reviewed suite and runner settings, hosted provenance inputs and relevant Node or Playwright controls. The launcher cleared inherited controls, installed the phase-specific values and checked for unexpected values before starting Node. The offline processes inherited no browser workload controls. The phase-environments.jsonl file records resolved values and arguments. The launcher and entry script passed PowerShell parser and Node syntax checks. The environment gate confirmed i5-9500, Playwright 1.65.1 and installed Chrome 158.0.8127.38.

| Gate | Result |
| --- | --- |
| Audit self-test | 90/90 |
| Descent attribution self-test | 54/54 |
| CPU throttle self-test | 14/14 |
| Provenance self-test | 10/10 |
| Native browser preflight | 0 passed, 1 failed, exit 1 |
| Attribution | Unreached, zero descents |

Preflight confirmed CDP CPU ×4 applied, 400×850, DPR 2 and an available WebGL context. The first state snapshot reported vis3d present and sys, planet, setView and climbOut absent. The preflight failed page-ready and shared-scope, and the runner reported no page errors. This is a setup-gate failure. The snapshot is consistent with bootstrap still being in progress. The captured evidence does not establish whether the page subsequently became usable. Hardware renderer identity was not reverified during this attempt because the launch stopped at preflight.

The explicit stop condition was applied. No repeat preflight, attribution launch, frames, profiles or traces. The next review can consider a bounded readiness wait in a launcher-only preflight adapter before calling the unmodified reviewed preflight, while continuing to require all existing gates.

The prior identity stop and offline-gate stop remain unchanged. Both hosted archive checksums were independently rechecked and matched. No production changes, workflow dispatch, GPU switching, or merge occurred.
