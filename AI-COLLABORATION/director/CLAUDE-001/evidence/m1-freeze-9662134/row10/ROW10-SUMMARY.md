# M1 row 10 at 9662134: save round trips old → new → old (P-M1 r3 §2)

- **Method:** the DIR-D153 chain-r2 method, unchanged (`v_xchain.js`, copied byte for byte from `save-roundtrip-001/chain-r2/`). New build = 9662134.
- **Starting save:** the `realms` fixture, as in chain-r2.

| Chain | live identity | opened identity | settings | year | step | verdict |
|---|---|---|---|---|---|---|
| 61b09cd → 9662134 → 61b09cd | `4a4947045be1d5b3` at all 3 links | `b682bfbd05a7684a` at all 3 | identical | 1542 ×3 | 74036 ×3 | **PASS** |
| 3e7be7b → 9662134 → 3e7be7b | `4a4947045be1d5b3` at all 3 links | `b682bfbd05a7684a` at all 3 | identical | 1542 ×3 | 74036 ×3 | **PASS** |

- **Same identity as chain-r2:** the live identity equals chain-r2's (`4a4947045be1d5b3`, at 602af10).
- **All six links** exited 0 with no page errors.
- **Intermediate saves:** committed if under 5 MB; otherwise their sha256 is listed in `intermediate-artifacts.sha256`.
