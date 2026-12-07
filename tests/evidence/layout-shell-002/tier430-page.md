# Page tier at 430×932 (desktop variants at 1400×850 in the same run)

Command (model suites skipped so the page tier runs at both widths):

```
W=430 H=932 bun tests/run.js --full --pages --skip <all model suites>
```

Raw output: `tier430-page.log` in this directory.

## Result

**52 of 55 page rows green; 666 checks passed, 5 failed.** The 55 rows are the
phone suites plus the desktop variants (`(desktop)` rows, 1400×850) that the same
run carries, including `s1_seam` and `v_l09` (registered on main in `6e59313`).

| row | result | note |
| --- | --- | --- |
| `s1_seam` | 24/25 | S1-09 only; see below |
| `v_l09` | 7/7 | |
| `v_advice`, `v_ledger`, `v_minimap`, `v_goals`, `v_story` | green at both widths | the shell's hosts, after the tray re-point |
| `v_b48` | INCOMPLETE in this run | `page.click('[data-sys="next"]')` waited for a control the phone places in a tray; **fixed after the run — 10/10 standalone** |
| `v_stepclock` | 6/10 in this run | timing checks under a host ~3× slower than the earlier run (25.5 s vs 8.7 s); **10/10 standalone, 9.8 s** |
| everything else | green | including `v_shape` 5/5 (it failed twice earlier on the same host) |

## S1-09, the one remaining seam failure

`s1_seam` passes 24 of 25 cases. S1-09 (a pair of taps under the 650 ms camera
lock) reports `no attempt produced the refusal pattern` with, per attempt,
`view surface → surface`, `tz NaN → 12`, `last action zoom` — the pair is honoured,
so the lock is not on when it lands. The probe's `#zin` click likewise does not
show a refused zoom (`tz` is `NaN` after the wheel out, so the case now measures
`z` as well). The gesture and lock code is `input.js`, which DIR-D229 keeps off
limits without separate authorization, so this is reported rather than changed.
The case passed 25/25 on this branch before the merge and on main's tier.

## Load effects

The same host produced three load-sensitive failures in different runs —
`v_shape` p90 40.4 ms then 43.1 ms, `v_stepclock` 25.5 s, and S1-09's 654–870 ms
attempts against a 650 ms window — and each passes when run alone on a quiet
host. They are recorded as host-load, not as product results.
