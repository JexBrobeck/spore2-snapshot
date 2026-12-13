# R331 · Experiment rotation

The first visible tool and its offset are saved on scroll. Resize ignores transient clamps and restores the same item after layout. Opening a new tray clears the anchor. The original decision 2 failure at 276510b stays in decision-2.log.

Windows Chromium, W=430 H=932, default query, node tests/serve.js tests/v_design_001_anchor.js. Both arms force scrollTop to zero during resize. After layout the planted arm additionally destroys the restored position. One run each in this order.

- RESET_ANCHOR=1 [planted](anchor-planted.log) 4 passed and 2 failed as required. Both rotations lost Raise and returned to Inspect at the top.
- RESET_ANCHOR=0 [candidate](anchor-candidate.log) 6 passed, 0 failed. Raise remained first visible at −14 px, scrollTop 80 on both rotations. Inspect stayed selected. A deliberate reopen started at zero. Neither run had page errors.

The control uses a settled scroll and a simulated resize clamp. It does not measure physical Safari momentum or a scroll and rotation in the same frame.
