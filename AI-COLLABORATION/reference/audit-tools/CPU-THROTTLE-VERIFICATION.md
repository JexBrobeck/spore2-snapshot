# PERF-003 target CPU control

The frozen runner already issued a CDP CPU command to its initial page when CPU was set. The experimental fresh page never went through that path. The workflow still overlays only the audit-tools directory onto the pinned frozen implementation. Its updated entry point applies the requested rate before calling either workload. The experiment also applies it to the fresh page before navigation and records both acknowledged rates. Cleanup resets to one and detaches each session. Failed application prevents measurement. These records represent CDP acknowledgement.

Use AUDIT_CPU (integer 1–20) and AUDIT_TARGET (preflight, descent or smoke) with `node tests/serve.js AI-COLLABORATION/reference/audit-tools/cpu-throttle-run.js`. Leave legacy CPU unset for the wrapper so the old runner does not also set it. The smoke expects AUDIT_CPU=4 and confirms the primary and a separate target. Mock verification: `node AI-COLLABORATION/reference/audit-tools/cpu-throttle-selftest.js`.

The landing branch now includes the complete reviewed dependency closure. Its audit-tool overlay was verified against implementation commit `2ca93a2bfbc8e5cb3d171be2871c7b0f42bebd31` at packaging commit `4705674f43cb8374ed54e560172d9f404273506a`. The mandatory workflow step runs the audit, descent attribution and CPU throttle self-tests under `set -euo pipefail`, appending their output to one evidence file.

After Director authorization, register the reviewed workflow on the default branch and select the reviewed landing ref for manual dispatch. That ref includes the tooling the workflow overlays onto frozen SHA `2b21e91bb0c05656c61cf00b2b518e388a6a0550`. Production freeze, workflow permissions and acceptance thresholds are unchanged. No workflow was dispatched.
