# BASELINE-001 Windows checkout and runtime comparison

The Windows x64 Node 24.23.0 executable matched the official release checksum. It reported V8 13.6.233.17-node.66, the same version as the Director's Linux Node 24.23.0 run in f3af3cd. The tested pin was 61b09cdb61d834e1af5ff11ba3599bfeef07932b. Each Windows checkout was clean before and after the command.

| Runtime and checkout | Exact-world result |
|---|---|
| Windows Node 24.23.0, ordinary CRLF checkout | t_herds FAIL, measured 58b00dc47b11db82 |
| Windows Node 24.23.0, fresh clone with core.autocrlf=false and verified LF source files | t_herds, t_knowhow, t_towns all FAIL, each measured 58b00dc47b11db82 |
| Linux Node 24.23.0, Director record f3af3cd | All three PASS, measured 1738def7c7ddf5d5 |

The Windows commands were `node tests/run.js --only t_herds` and `node tests/run.js --only t_herds,t_knowhow,t_towns`. The fixture SHA-256 was a2649aaedbe243c39021ddd7540f4b156c9e5f415ec1cf597f4b2735a2af2bd6 in both checkouts. The expected digest was 1738def7c7ddf5d5 in every test.

Changing the tested Windows Node patch and eliminating CRLF left the measured digest unchanged. The paired evidence supports a platform-specific environmental effect. The internal cause is still open. WSL was unavailable on this Windows machine, so there is no same-machine Linux run. BASELINE-001 remains open. No recut or expectation edit.
