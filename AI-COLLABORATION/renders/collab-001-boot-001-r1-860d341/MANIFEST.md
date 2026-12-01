# BOOT-001-R1 verification manifest

- Candidate checkout: `860d341fd8652eb2624597f12927386c6b363777`
- Original production correction: `2625b6e67d4128e750a862e68c9420e036028bf5`
- Branch under review: `boot-001-frame-init`
- Environment: Windows x64; Node.js 24.22.3; Playwright 1.65.1; system Google Chrome
- Query: default `?nostart`
- Verification disposition: PASS

| Artifact | Viewport | Procedure | Result |
|---|---:|---|---|
| `desktop-1400x850-startup-output.md` | 1400×850 | Three independent fresh launches of `tests/v_boot_order.js` | Each 17/17, exit 0, no page errors |
| `phone-emulated-400x850-startup-output.md` | 400×850 | Three independent fresh launches of `tests/v_boot_order.js` | Each 17/17, exit 0, no page errors |
| `desktop-1400x850-3d-smoke-output.md` | 1400×850 | One launch of `tests/v_3d_surface.js` | 26/26, exit 0, no page errors |
| `phone-emulated-400x850-3d-smoke-output.md` | 400×850 | One launch of `tests/v_3d_surface.js` | 26/26, exit 0, no page errors |
| `CHECKPOINT.md` | — | Consolidated independent result | PASS recommendation for reviewed gates |

Phone results are desktop Chrome viewport emulation, not physical mobile hardware.

