# EXEC-PARITY Stage A · DIR-D178

Stage A measures direct-core repeatability on main `bad45ff` using the fixtures and schedule from plan `ac03c3b`. Two instrumented continuations start from independently restored copies of each fixture's current Planet. Each checkpoint also has a separate uninstrumented continuation from a fresh restore.

## Commands

From the repository root, using the pinned runtime in `tests/REFERENCE-RUNTIME.json`:

```sh
git rev-parse HEAD
node --version
node -p 'process.versions.v8'
sha256sum "$(command -v node)" tests/fixtures/realms.s2w.txt tests/fixtures/mature.s2w.txt tests/fixtures/living.s2w.txt
node tests/t_exec_parity_a.js --fixture tests/fixtures/realms.s2w.txt --checkpoints 0,48,480
node tests/t_exec_parity_a.js --fixture tests/fixtures/mature.s2w.txt --checkpoints 0,48,480
node tests/t_exec_parity_a.js --fixture tests/fixtures/living.s2w.txt --checkpoints 0,48,480
```

Append `--output <new-file.json>` to retain both copied authority graphs, the two execution envelopes and the three independent control graphs per fixture. Each run prints the fixture SHA-256, effective switches, restored job inventory, state and envelope hashes, RNG words and mismatch paths. The harness exits 2 after a matching run on an unqualified runtime. A repeatability or instrumentation difference exits 1.

## Comparison boundary

- **EP-C01.** The authority record is a detached copy of the current Planet's data graph, including exact float bits, typed backing buffers, property presence, sparse holes and aliases. It has an independent first-difference comparator and SHA-256 digest. The game save hash is supplementary. The separate envelope records policy, selected fixture body, execution order, original pending work, every attempted call and return value, and checkpoint job state. Wall-time `stageMs` is omitted. Rebuilt noise code is represented in the execution envelope by its source hash and saved seed.
- **EP-C02.** The fixture helper's initial sliced setting is recorded. Both effective switches are set and verified as false. Existing `_half`, `_jd`, and reconstructed `_job` phases are inventoried. The harness issues no flush. A restored sliced job continues through normal direct calls before new annual work uses the synchronous policy. Effective model switches and the fixture's geological pace are retained.
- **EP-C03.** Stage A executes direct Planet calls without the browser authority loop. Goal timer ticks, evaluations and grants, explicit save requests and autosaves, frame steps and autonomous Roamer visits are separate zero entries. Browser event attribution is exercised in the played-world stage.
- **EP-C04.** State and envelope equality show repeatability. The uninstrumented controls advance directly to one terminal checkpoint before any state probe, verifying that trace and earlier captures did not alter the trajectory. This characterization does not establish scheduler correctness or qualify the CAL bridge.

## Windows characterization

Planet state, exact RNG and the terminal-only controls matched at all nine checkpoints. Both traced execution envelopes matched for each fixture. Each trajectory reached 480 successful steps in 480 attempted calls. All inputs restored with a pending legacy job and no `_half`; the job heads were at phase 14 of 26 (realms), 14 of 18 (mature) and 12 of 16 (living), zero-indexed.

| Fixture | Saved physical step | Game save hash at 0 | At 48 | At 480 |
| --- | ---: | --- | --- | --- |
| realms | 74036 | `2dbfffd1679a74a1` | `7da15705576833bc` | `76496b2d8bbba1df` |
| mature | 7124 | `4e9dd1f366a4f4ba` | `89e2d61c333982e6` | `307c6746a9a0e6e2` |
| living | 14516 | `456ba776eb040e76` | `eca4abe3fb7c0fe4` | `0eba78ca69ba8ac5` |

The characterization host was Windows x64, Node 24.22.3, V8 13.6.233.17-node.63 and Acorn 8.19.0. All three invocations reported ENV-MISMATCH and exited 2. The exact-pin Linux qualification is pending. These digests record same-runtime repeatability and establish no new cross-platform references.
