# COLLAB-001 · PERF-003 Experiment 3 recovery checkpoint

The binary-safe recovery completed. All 22 files in the reviewed tooling Git tree matched the overlay manifest, raw SHA-256 values and reviewed Git blobs. The ignored historical source result stayed in place. Prior preflight outputs were preserved separately. The frozen production checkout stayed at 2b21e91bb0c05656c61cf00b2b518e388a6a0550 with no production differences. The tooling checkout stayed at 1fb2447be05876b16b6efcc019c0d823f5224bcb. The earlier identity-stop evidence remains intact.

The first offline suite stopped the launcher with 87 passed, 3 failed, exit 1. The failing perf-closeup checks were the clean desktop verdict, its success exit, and detection of a slow desktop result. The recovery launcher set W=400 before the offline suite, so those desktop mocks were classified as phone runs. This is launcher setup contamination. No production runtime behavior was exercised.

The remaining three suites, browser preflight, renderer verification and attribution were not reached. Zero descents ran. No frame records, profiles or traces were generated. No retry, workflow dispatch, production change, or merge occurred. The next authorized launcher should isolate mock defaults from browser-only environment settings and apply the 400×850 experiment configuration after the offline suite.
