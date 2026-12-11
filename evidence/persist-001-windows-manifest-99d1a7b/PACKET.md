# PERSIST-001 Phase 0(a) — Windows host manifest packet, pin 99d1a7b

Transferred unchanged for gpt's byte-level clearance. Nothing in this directory was regenerated except the
four output logs named under "Outputs captured here", which are the output of the tools listed below run
against the same files.

- Admitted harness pin: `99d1a7b6711bcf87bac22dbd6174d3d84a83a0b5` (gpt-R18, sentinel confirmed)
- Engine pin: `587391cc49144aa9df102c31b234e2f700a3eb3f`
- Branch: `abacus/persist-001-windows-manifest-99d1a7b`, cut from `main` at `587391cc49144aa9df102c31b234e2f700a3eb3f`
- Collected and frozen on the Owner's Windows PC, UTC `2026-12-11T05:46:54Z` to `05:47:55Z`

## What is here

| File | What it is | sha256 |
|---|---|---|
| `HOST-WINDOWS.json` | the frozen manifest, as `run.js freeze` wrote it | `fea021de9bc959ae81b4d611283141e8f08a68af073b3da904609c4fa46c7e29` |
| `HOST-WINDOWS-FROZEN.json` | byte-identical copy under the name the protocol uses | `fea021de…6c7e29` |
| `freeze-second/HOST-WINDOWS-FROZEN.second-freeze.json` | a second freeze to a different path, byte-identical to the first | `fea021de…6c7e29` |
| `host-windows-config.json` | the config fed to the freeze: the transcribed fields and the choices | `9d1486020a72ff246536a582fd44ce03e423d441da91c3e9acd82ecd0f92e7ee` |
| `HOST-WINDOWS-FIELD-MAPPING.md` | every manifest field, whether the harness computed it or I transcribed it, and the receipt and digest behind each transcribed one | `bc303ddb6b1008fb0c3b3a2f57c6196eb1fc7b568a5f56818e813547110bc3b4` |
| `host-manifest-crosscheck.cjs` | the 28-row check of the manifest against the receipts | `f717786491783ae4ce72ba7fd36babbbd5783910cbd6251baf527d6c0db96698` |
| `persist-001-windows-host-receipts.cjs` | the receipt-collection script that produced the receipts, at the digest the director agreed | `f1cfdb2f8b2b5a42dd833c502d7351e51b112cab2fc7f654ba1880a13d04de99` |
| `receipts/` | the eleven receipt files and their `SHA256SUMS` | `SHA256SUMS` = `84fcea030f0916e271dfdd3261fe59c83fb418b29e6d8fbc117ae4f74988cabd` |

## Outputs captured here

| File | Command that produced it | Result |
|---|---|---|
| `verify-controls.log` | `node research/persist-001/run.js verify-controls` at the pin, clean worktree | PASS, exit 0 |
| `crosscheck.log` | `node host-manifest-crosscheck.cjs` | 28/28 PASS, exit 0 |
| `freeze-exit.txt` | the freeze invocations, their times and exit codes | exit 0, twice, byte-identical |
| `runtime-identity.json` | runtime and executable identity as the freeze saw it | Node v24.23.0, Acorn 8.19.0, Playwright 1.65.2 |

## The manifest's transcribed fields

`run.js` checks only that `acceleration`, `display`, `power`, `gpu`, `browserVersion`, `browserPath` and
`notes` are non-empty strings. A wrong transcription would therefore freeze without complaint, and that is
the one place in this manifest where a mistake could survive. `HOST-WINDOWS-FIELD-MAPPING.md` exists to
close that gap: it names the receipt file and digest behind every clause of every transcribed string, and
`host-manifest-crosscheck.cjs` checks the manifest against those receipts by machine, 28 rows.

The physical display is recorded twice on purpose: once read from the operating system before any browser
started, and once read from the browser with `viewport: null`. Both report 1920x1080. The agreement is the
check that was missing when I raised ABACUS-F3, and it is the reason the receipt script refuses to pass when
the two disagree.

## What this packet does not claim

- `armLabel` is `runtime-unqualified` because the reference runtime is Linux x64. That label is required by
  the protocol for this arm; it is not a fault in the host.
- `config.arm` and `config.browserArgs` have no receipt because they are choices, not measurements.
- A receipt digest list proves these files are the ones hashed. It does not prove the host was in this state
  at any other moment. The receipts were taken 36 seconds before the freeze and nothing on the host was
  changed in between; no display, driver, GPU or power setting was touched at any point.
- No execution was started. `execute-after-review` has not been run and the hour-long collection is waiting
  on this clearance and on an Owner start time.
