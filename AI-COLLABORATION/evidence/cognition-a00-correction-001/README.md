# Evidence — A00 correction (AD-D039)

| Field | Value |
|---|---|
| Branch | `research/cognition-a00-correction-001` |
| Base | `bfbb65066c80c8b81b7077cacca757e89398e24c` |
| Implementation head | `48691362cee3a10760dd966baf8393dd4aaa47a2` |
| Run kind | `commit` |
| Gates | 10 / 10 PASS |
| Subcases | 186, no failures |
| Sources bound | 30, by raw bytes, canonical text and pinned blob id |
| Sources unchanged during the run | yes |
| Historical evidence unchanged | yes |
| Runtime | win32 x64, Node v22.13.0, no Acorn — **not qualified** |
| Acceptance | candidate delivered; qualified Linux still owed |

## Files

- `manifest.json` — commit, dirty hash, runtime identity, 30 source records, per-step exit codes,
  raw log hashes, gate summaries, acceptance verdict.
- `a00-01.json` … `a00-10.json` — one record per gate, with subcases, groups, failures and metrics.
- `a00-01-cells.json` — per-cell counts, first difference, maximum absolute difference.
- `*.stdout.log`, `*.stderr.log` — raw output, one pair per gate.
- `PUBLISHED.sha256` — hash of every published file except itself.

## What the run shows

1. The evaluator refuses a nonzero or signed `-0` frozen recurrent weight; B1-8 accepts the same
   weights; a zero-block B1-Z equals B1-8 exactly.
2. An opposite-truth no-information control is valid, balanced and scoring-eligible; a changed row
   or a foreign scenario is still refused.
3. The developmental contract and the original numeric types are validated before coercion, a getter
   is read once, and a restored record continues exactly for 20 steps.
4. Ten altered implementations fail the acceptance predicate across thirteen detections; a no-op passes it.
5. Eligible loci are distinct; 202 decisions address 202 unique keys; realized 5 against expected
   4.04 is reported, not compared.
6. The real runner refuses a false-green step, a non-empty publication directory, and a missing
   artifact; its inventory excludes its own checksum file.

## What it does not show

- It is not a qualified run. Windows is a cross-check; the qualified Linux identity is owed.
- It does not score the no-information control; it validates the construction.
- It does not cover defects outside the thirteen planted classes.
- It does not modify the frozen candidate `bfbb650` or the frozen implementation `5ec4720`.
