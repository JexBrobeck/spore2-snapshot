# T36 · Wildlife renderer review

**Player build** [c7656c22](https://github.com/JexBrobeck/spore2-snapshot/commit/c7656c22134e63199aebf3f2d1ca4cd527b509f1) on `astra/life-slice-1`. [Run the game and inspect the limits](T36-WILDLIFE.md). Use `node tests/life-slice-1/play.cjs` in a checkout of the player build. Open its loopback address in Chrome. Choose **Start watching → Wildlife** by Cells, or **Atlas → Wildlife** on a narrow screen. Try **Trace**, **Pair 19** and the slider on Shore. The world clock is real. Shore, Current and Reef are paid development examples. No live lineage or ecological effect is claimed at this pin.

## What changed after the pre-read

| Concern | Behavior and falsification |
| --- | --- |
| F1, shade accounting | `guide-faults.cjs` independently totals every transferred typed array plus both shape keys. The 65,536-byte shade map is in the measured bank and contains a shadow. |
| F2, F3, F8, delayed failure and notification | Close cancels work. An active packet failure displays **Branches · Retry**. Tests reject one packet, preserve Trace and selection 19 on retry, crash a second worker, reuse a healthy cached surface and inject late failures after supersession and close. Both layouts retire five of five workers. |
| F4, early close | The browser controls in `guide-entry-races.cjs` count entries through a successful reopen. The archive records one entry for `close`, two for `compile` and one for `retry`. Each records one completed worker request. These counters do not measure outstanding shader polls. |
| F5, sustained slider input | The first stress run at four input events per frame failed. Always superseding the worker prevented any intermediate frame. Coalescing to the latest sample after each completed build fixed it. Both 30-second passes displayed all 33 steps. The passes sent 7,180 and 7,188 events, p95 lag 2 steps, p99 3, maximum 5 and 3. P95 pose 2.2 ms, UI 2.1 and 2.0 ms. Four synthetic event handlers together cost another 1.4 and 1.3 ms p95, separately timed. Frame p95 / p99 17.0 / 17.1 ms in both. |
| F6, repeated visits | `guide-recovery-extended` logged one parked 148,524-byte cove on all 100 returns. In `guide-desktop`, the final bank reading was one retained Shore entry of 632,862 bytes. The test asserts the entry count. The archive has no retained size for either other form. |
| F7, fallback | The `guide-fallback` control reserved 32,920 triangles. Only this control’s own bank logged seven requests, zero posted to the worker, zero completed, zero entries and zero bytes. The 1 MiB limit including shadow is a design budget. This control measured no fallback packet size. Separately, the largest of six checked adult packets used 625,792 bytes. The packet checks covered 72 viewport/sample combinations and 720 deliberately lowered limits. |

**Form geometry.** The three `guide-desktop.forms` samples each describe a single rendered frame. They recorded 51,662, 46,876 and 51,580 triangles in form order. These counts measure drawing work. The retained storage figure above comes from the separate final `guide-desktop.bank` reading.

## Entry and replay

With Chrome for Testing 159.0.8154.6, verified RX 550, Node 26.15.0, Playwright 1.65.2, 1400 × 850 and a paused world, three fresh launches per condition gave these click-to-first-render callback times. The changed code adapts the T38 idle import, starts worker work before context creation and overlaps material compilation with the worker. It creates no graphics context at idle. Having a page settle and loading a module are separate effects.

| Condition | Three entry samples in ms | Median |
| --- | --- | ---: |
| Click at boot | 453.5, 448.8, 448.8 | 448.8 |
| Two-second settle, idle import off | 310.1, 307.5, 317.8 | 310.1 |
| Same settle, idle import verified | 266.0, 267.7, 264.2 | 266.0 |

The second and third visits across these trials took 29.1–38.5 ms. All three entry conditions ran the real game. These callback timings say nothing about physical scan-out. A copy of the game served by the local launcher was tested separately in installed Chrome. No external service is required. The installed Chrome check and the narrow desktop layout runs do not qualify another physical device.

## Real-time play and fast-forward

The formal T36 relay went out at 14 launches as the Director requested. The final comparison below retains all 24 successful launches. No run was removed for slow frames. This uses the pre-T41 clock at c7656c22 on a shared Windows 11 Pro computer with an i5-9500, 16 GiB, Balanced power, RX 550 driver 31.0.21927.6001 and two 1920 × 1080 displays at 59 Hz. No thermal control or exclusive access to the host. The working tree and binary were checked for each launch. The guide confirmed its active adapter. The map used the same launch flag and has no WebGL timer.

At 1400 × 850, each setting starts a new Chrome for Testing process three times. The sequence per round is 1×, 16×, 64×, 4×, Wildlife then the map for each. The second 120-second pass follows the first in that process and world. It is later in simulation time, so do not isolate a cache effect from this contrast. The first pass starts after initial entry. Wall time covers 5760.7 measured seconds in 48 windows.

The table uses the median of the three individual measurements per window with the range in parentheses wherever the rounded values differ. Frame intervals and costs are milliseconds. Sim, pose, combined UI and GPU give p95 costs. Over 33⅓ is the count of callback gaps longer than one 30 Hz interval. Steps/s counts whole steps. Dropped seconds are removed by the game clock during that single pass. Targets are 4, 16, 64 and 256 completed steps/s.

| Speed | View | Pass | p95 | p99 | Worst | Over 33⅓ | Sim | Pose | UI | GPU | Steps/s | Dropped s |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1× | guide | first | 17 | 17.1 | 100.1 (100.1–100.2) | 2 (1–3) | 4 (4–4.4) | 0.5 (0.5–0.7) | 0.9 (0.9–1.3) | 5.02 (5–5.03) | 3.99 (3.99–4) | 0 |
| 1× | guide | warm | 17 | 17.1 | 33.4 (19.6–83.7) | 1 (0–2) | 4.4 (4.1–4.5) | 0.6 (0.5–1.1) | 1.2 (0.9–1.4) | 4.98 (4.92–6.6) | 4 | 0 |
| 1× | map | first | 17 | 17.1 | 116.8 (100.3–183.1) | 5 (4–5) | 4.5 (4.1–4.5) | – | – | – | 3.99 | 0 |
| 1× | map | warm | 17 | 17.1 | 66.7 (33.4–199.8) | 2 (1–2) | 4.4 (4–4.7) | – | – | – | 4 | 0 |
| 4× | guide | first | 17 (16.8–17) | 17.1 (17–50.1) | 166.9 (116.7–200.1) | 4 (1–151) | 5.1 (4.4–7.2) | 0.6 (0.4–0.8) | 1.1 (0.9–1.7) | 4.97 (4.88–5.02) | 15.97 (15.97–15.98) | 0 |
| 4× | guide | warm | 16.8 (16.8–17) | 17.1 (17–33.3) | 233.6 (200.2–317) | 3 (2–63) | 6.3 (5.6–8.2) | 0.7 (0.4–1.2) | 1.2 (0.9–1.8) | 4.88 (4.8–4.89) | 15.98 | 0 |
| 4× | map | first | 17 (16.9–17) | 17.1 (17–17.1) | 116.6 (100–116.8) | 5 (5–7) | 5.6 (4.4–5.7) | – | – | – | 15.97 | 0 |
| 4× | map | warm | 17 | 17.1 | 233.6 (200.2–233.6) | 3 (3–4) | 6.5 (5.7–6.6) | – | – | – | 15.98 (15.98–15.99) | 0 |
| 16× | guide | first | 17 | 17.1 | 200.1 (183.4–233.5) | 18 (9–30) | 10.9 (10.8–11.6) | 0.3 | 0.7 | 4.92 (4.77–4.92) | 63.83 (63.6–63.83) | 0 |
| 16× | guide | warm | 17 (16.8–33.3) | 19.2 (17.1–50.1) | 133.5 (116.9–135.6) | 45 (6–297) | 13.5 (11.8–20.4) | 0.3 (0.3–0.4) | 0.8 (0.7–1.8) | 4.92 (4.8–4.93) | 63.97 (63.92–63.98) | 0 |
| 16× | map | first | 17 (16.9–17.5) | 17.1 (17.1–50) | 266.9 (200.2–300.3) | 21 (12–225) | 12.5 (11.2–18) | – | – | – | 63.74 (63.51–63.81) | 0 |
| 16× | map | warm | 17 | 17.1 | 66.7 (50–83.4) | 7 (4–18) | 12.8 (12.1–13.3) | – | – | – | 63.97 (63.97–63.98) | 0 |
| 64× | guide | first | 16.8 (16.8–33.4) | 33.4 (33.3–83.4) | 216.9 (200.2–367.1) | 106 (65–548) | 17.8 (17.7–27.3) | 0.3 (0.3–0.6) | 3.5 (3.2–4.4) | 4.86 (4.86–4.9) | 157.78 (116.33–161.9) | 37.6 (36.32–56.23) |
| 64× | guide | warm | 16.9 (16.9–33.3) | 33.3 (33.3–50.2) | 100.4 (66.8–166.8) | 61 (57–302) | 18 (17.8–22.1) | 0.3 (0.3–0.4) | 5.7 (5.6–5.7) | 4.87 (4.85–4.91) | 157.4 (133.91–157.64) | 44.17 (44.07–55.39) |
| 64× | map | first | 16.8 (16.8–33.3) | 33.4 (33.4–33.5) | 200.3 (200.1–216.9) | 123 (110–259) | 17.6 (17.6–19.9) | – | – | – | 157.73 (140.59–159.94) | 38.21 (37.2–46.68) |
| 64× | map | warm | 16.8 (16.8–17.3) | 33.4 | 66.8 (66.7–83.3) | 161 (98–197) | 18.6 (17.8–18.9) | – | – | – | 147.24 (133.01–156.85) | 48.89 (44.41–55.6) |

**Findings.** At 1× the guide delivered 3.99–4.00 steps/s. At 4× it delivered 15.97–15.98. At 16× it delivered 63.60–63.98. At 64× the guide delivered 116.33–161.90 and the map 133.01–159.94 steps/s. Wildlife dropped 36.32–56.23 seconds per 120-second interval at 64×. Both views fell short of 256 steps/s. A smooth-looking frame interval does not establish the requested world speed.

The guide missed the 35 ms p95 limit in 0 of 24 windows and the 50 ms p99 limit in 4. Map counts were 0 and 0 respectively. Across all guide windows, 13 exceeded 8 ms scheduled work, 0 exceeded 4 ms pose and 4 exceeded 4 ms UI. Maximum GPU p95 was 6.60 ms against 20. GPU queries issued 168693, invalid 0, skipped 0. Peak payload in the 8 MiB bank reached 8385352 bytes.

The third round includes an especially slow 16× second pass and both 64× guide passes. The 64× first pass in that round measured 83.4 ms frame p99 and 116.33 steps/s. A 367.1 ms gap remains in that log. The 16× map first pass includes a 300.3 ms gap. There is no trace attributing those stalls to a particular process. Keep these outliers in the series. The console, the optional graphics profile and the unobserved physical display are different scopes.

### Reproduce the table

Run `node tests/life-slice-1/wildlife-results.cjs` at the evidence commit. It validates the build pin, clock continuity, return controls and teardown in the [compressed run data](wildlife.json.gz) before printing the comparison. The file contains the per-launch measurements, not every frame. Its SHA-256 is `3a34828d4b643ea22717154295e286be78373bc3a19db7c9188217d119493428`. To run the game and repeat measurements, check out the player pin above. The separate retention diagnostic at the evidence commit is `node tests/life-slice-1/guide-heap.cjs`, also with `--idle`. It takes snapshots in memory and reports totals only.

## Why a zoom or a long slider drag cannot expand the scene

The [shared ceiling](T36-WILDLIFE.md#how-the-limits-work) applies before submission. In the guide only one animal is present. Its focus surface has a 24,000-triangle limit. User controls change its viewing transform or request another bounded graph. The worker accepts one job at a time. A later request replaces the queued intent. At most one complete habitat and one displayed subject can be submitted. The earlier 40-animal test and its separate crowd limits are documented in [T36-SCHOOL](T36-SCHOOL.md).

| Shore at step 32 | Desktop | Touch layout on PC |
| --- | ---: | ---: |
| Internal pixels | 713,804 | 359,608 |
| Draws / triangles including scenery | 7 / 51,580 | 7 / 51,580 |
| GPU geometry reserve, bytes | 1,716,200 | 1,716,200 |
| Texture reserve | 147,456 | 147,456 |
| Target estimate | 25,696,944 | 12,945,888 |
| Cache reserve | 9,682,472 | 9,682,472 |
| Snapshot reserve | 8,388,608 | 8,388,608 |
| Build staging reserve | 6,812,160 | 6,812,160 |
| Sum of reservations | 52,443,840 | 39,692,784 |

The habitat plus Current cost 51,662 triangles. These byte counts include reserved headroom. See the separate browser memory measurements. The pixel limit accounts for sample count. The driver, browser, game, temperature, frame presentation and arbitrary JS object allocations remain outside these ceilings. A second process or hot room can affect the PC even when a view meets every rendering limit.

## Visual direction for the next study

I choose **B up close with A at a distance** from [Duet’s T42 options](https://github.com/JexBrobeck/spore2-snapshot/blob/b46704a60da1f3ca5929f5baa2cc383862ea7fa5/AI-COLLABORATION/duet/T42-VISUAL-IDENTITY.md). At focus the viewer should see a new growth site join its parent. Give paid joins distinct planes, tapered segments and a narrow change of material at each seam. Reserve glints for paid sense-rich tissue. Use the same asymmetric outline with fewer facets farther out. Trace and real motion should still read across the change. Reject any head, eyes, feet or symmetry introduced only by the renderer. The player observes descent and selection, with no catalogue of parts. This choice is design direction. The timed build retains the established focus surface.

## Return visits and the memory limit

The 20-exit and 100-exit runs passed the graphics release and state checks. The cumulative allocation and release totals at the last exit were 756 each for the 20-return run and 3,636 each for the 100-return run. These totals include the initial 36 allocations. Both runs ended with zero live tracked buffers. Each detected an injected 256-byte leak. The pixel hash of the selected site 19, Trace on, zoom 1.2 matched on re-entry, after background, freeze, resume, and following a deliberately lost and restored graphics context. No ordinary context loss was observed. The paused world and its random state were unchanged. `wildlife-live.cjs desktop` passed 26 checks in `wildlife-live-desktop`, and `wildlife-live.cjs touch` passed 24 in `wildlife-live-touch`. The separate paused comparison used world hash `a3c4d40811dd0d84`.

**Raw heap target missed.** In the 100-return run, collected JS plus backing store rose from 12,274,414 bytes at first exit to 13,264,588 bytes. That is +8.1%, or +6.8% even against the first actual return. The parked pool is present in both measurements. Do not grant another copy of it as slack. The final five collected totals ranged from 13,256,188 to 13,264,588 bytes. Backing store stayed at 7,287,036 bytes throughout those five samples. The 122-byte increase spans the first exit (7,286,914 bytes) through the last exit. Summed process working sets changed from 736,808,960 to 696,201,216 bytes. Private bytes changed from 614,064,128 to 632,352,768 with 11 then 10 processes. Those totals can count shared pages more than once.

An independent 200-return run and an idle control used Playwright and in-memory heap snapshots outside timing. Node category names are from the browser. These are separate runs with different instrumentation and no raw snapshots on disk.

| Test | Collected JS + backing at start → end | Change | Change in code category | Residual change |
| --- | ---: | ---: | ---: | ---: |
| 200 returns | 13,236,932 → 14,288,308 | 1,051,376 | 985,568 | 65,808 |
| 200 idle cycles | 13,218,883 → 13,420,302 | 201,419 | 192,456 | 8,963 |

The code category rose by 985,568 bytes over 200 returns, or 93.7% of the 1,051,376-byte increase. That leaves 65,808 bytes outside the code category. The idle control also grew, by 201,419 bytes in total, including 192,456 bytes of code (95.6%) and 8,963 other bytes. The similar shares alone cannot distinguish compilation caused by returns from ordinary growth during idle time. At visits 100 and 200, the object count was 6,757, the graphics and backing node count was 359, and the listener count was 348. Retained array buffer views were unchanged from entry. The raw heap target remains missed and these measurements cannot rule out leaks.

## Other checks and limitations

The ordinary controls at this pin passed the 32-organism sealed trace with 112 exact boundaries, two rejected faults and 493,599 bytes. Growth operators, geometry, stance, crowd, skin, reservations, limits, stream and packing all passed. An earlier `v_frame2.js` screenshot probe produced no assertion count and the runner rejected it. The scored layout and view-fill checks run here supply separate assertions. A read-only apply check against a Build 2 archive at `2eff5c8f` succeeded. It is not a merge or a test of a combined build.

The earlier series at `77f9a1b5` stopped at the PC reboot after five complete launches. The empty 64× map log is invalid. The five complete logs remain separate under `before` in the evidence. The [T38 reference series](https://github.com/JexBrobeck/spore2-snapshot/blob/3e877c77bfd6929356d594ab0272337e7903904a/AI-COLLABORATION/freebuff/life-slice-support/HANDOVER.md) independently completed all 18 launches on the earlier renderer. Its guide/map medians at 64× matched within 0.1 step/s on each pass. It is separate from this revision.
