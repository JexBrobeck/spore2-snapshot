# BOOT-001 runtime verification manifest

- Verification checkout: `15fb9a93e36aa77889d83e4c9126dd0c8116f915`
- Production correction: `2625b6e67d4128e750a862e68c9420e036028bf5`
- Environment: Windows x64; Node.js 24.22.3; system Google Chrome; Playwright 1.65.1
- Profiles: 1400×850 desktop and 400×850 phone emulation
- Launches: three fresh browser launches per viewport
- Disposition: FAIL

| Artifact | Provenance | Status |
|---|---|---|
| `desktop-1400x850-boot-order-output.md` | Three independent `tests/v_boot_order.js` launches | 1 passed; 2 failed |
| `phone-emulated-400x850-boot-order-output.md` | Three independent `tests/v_boot_order.js` launches | 0 passed; 3 failed |

## Findings

- Desktop launch 1 passed all 11 assertions with no page errors.
- Desktop launches 2 and 3 each passed 4 and failed 7 assertions.
- All three phone-emulated launches each passed 4 and failed 7 assertions.
- In every failed launch, `Saves` was available and no uncaught page error was recorded.
- In every failed launch, `frame` and `aTick` remained undefined, the loop was absent, the splash did not clear, startup did not finish, and the frame counter did not advance through the observation window.
- The post-observation checks still found `Saves` and did not throw while reading `__sys`, but did not establish an initialized usable game.
- The failure is intermittent on desktop and reproducible in all three phone-emulated launches under this campaign.
- Conditional `v_3d_surface.js` smoke verification was not run because BOOT-001 did not pass startup verification.
- Phone results are Chrome viewport emulation, not physical mobile hardware.

No production, tooling, test, fixture, diagnostic, threshold, or reference-hash file was modified.

## Commands

Using the same isolated Node and Playwright packages plus `CHROME_PATH=C:\Program Files\Google\Chrome\Application\chrome.exe`:

- `W=1400 H=850 node tests\serve.js tests\v_boot_order.js` — three fresh launches.
- `W=400 H=850 node tests\serve.js tests\v_boot_order.js` — three fresh launches.

