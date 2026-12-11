# HOST-WINDOWS-FROZEN.json — field to receipt mapping

Every field of the frozen Windows manifest, where it came from, and the digest of the file it came from.
A reader who was not present can check the transcription from this file instead of trusting it.

Frozen manifest: `spore2-review/persist001/HOST-WINDOWS-FROZEN.json`
manifest sha256 `fea021de9bc959ae81b4d611283141e8f08a68af073b3da904609c4fa46c7e29`
Manifest is 3799 bytes, one line, written by `run.js freeze` at pin `99d1a7b6711bcf87bac22dbd6174d3d84a83a0b5`.

Config fed to the freeze: `spore2-review/persist001/host-windows-config.json`
config sha256 `9d1486020a72ff246536a582fd44ce03e423d441da91c3e9acd82ecd0f92e7ee`

Receipts: `spore2-review/persist001/host-receipts/`
receipts `SHA256SUMS` sha256 `84fcea030f0916e271dfdd3261fe59c83fb418b29e6d8fbc117ae4f74988cabd`

## Two kinds of field, and why the difference matters

The manifest has fields the harness **computed** and fields I **transcribed**. The computed ones cannot be
wrong without the run failing; the transcribed ones can be wrong and the run will not notice, because
`run.js` only checks that they are non-empty strings. Every transcribed field is listed here with the
receipt it came from.

Fields the harness computed: `head`, `engine`, `runtime`, `host.kernel`, `host.glibc`, `host.cpus`,
`host.vcpus`, `host.ramBytes`, `playwright`, `browserHash`, `source`, `original`, `transformed`, `world`,
`viewport`, `deviceScaleFactor`, `viewportNote`, `armLabel`.

Fields I transcribed from receipts: `config.acceleration`, `config.display`, `config.power`, `config.gpu`,
`config.notes`, `config.browserPath`, `config.browserVersion`, `config.browserArgs`, `config.arm`,
`config.headless`, `config.refreshHz`.

## Mapping

| Manifest field | Value | Source | Receipt file | Receipt sha256 |
|---|---|---|---|---|
| `head` | `99d1a7b6…a83a0b5` | `git rev-parse HEAD` inside `run.js` | — | computed |
| `engine` | `587391cc…0a3eb3f` | `fixture.json` engine field | `fixture.json` in `source` | computed |
| `armLabel` | `runtime-unqualified` | derived from `Runtime.check()` gate | — | computed |
| `runtime.qualified` | `false` | `Runtime.check()` at freeze | — | computed |
| `runtime.envMismatch` | `platform win32 ≠ linux` | `Runtime.check()` | — | computed |
| `runtime.environment.nodeBinarySha256` | `1a86b01b…c08c25` | `hash(fs.readFileSync(process.execPath))` | `host.json` `nodeExecutableSha256` | `a072219c71d98f8efdb6f1d3ef148faba3870da19420e0b233bd8ce0b107ec3d` |
| `host.ramBytes` | `16979660800` | `os.totalmem()` | `host.json` `ramBytes` | `a072219c…ec3d` |
| `host.vcpus` | `6` | `os.availableParallelism()` | `host.json` `threads` | `a072219c…ec3d` |
| `host.cpus` | 6 × i5-9500 3.00 GHz | `os.cpus()` | `host.json` `cpu` | `a072219c…ec3d` |
| `host.kernel` | `10.0.26300` | `os.release()` | `host.json` `os` (build 26300) | `a072219c…ec3d` |
| `host.glibc` | `null` | not a glibc host | `host.json` `os` | `a072219c…ec3d` |
| `config.arm` | `desktop` | my config, from the task | — | transcribed, no receipt |
| `config.headless` | `false` | my config; the protocol requires a visible window on desktop | `foreground.json` `visibilityState visible` | `6919ed1d4a036389d2beca3401e425dc56e5d101c3a0c39ba9ccbbce30f71ff4` |
| `config.refreshHz` | `60` | `fixture.json` `desktopRefreshHz`, asserted equal by `run.js:58` | `refresh.json` three windows | `b324125cc876177c9f1357a0f7b37b2d8d824a646ea18e01e668694b9fa8532e` |
| `config.browserPath` | `…/chromium-1255/chrome-win64/chrome.exe` | my config | `browser.json` `path` | `c3887484d0286442166577a584b5345113dd929368599b2e69131e36a8aadb9a` |
| `config.browserVersion` | `159.0.8154.6` | my config | `browser.json` `reportedVersion` = `Google Chrome for Testing 159.0.8154.6` | `c3887484…db9a` |
| `config.browserArgs` | `--no-first-run --no-default-browser-check` | my config; the exact list passed to `chromium.launch` | — | transcribed, no receipt |
| `browserHash` | `9b5b0b9d…de1757e` | `hash(fs.readFileSync(config.browserPath))` | `browser.json` `sha256` | `c3887484…db9a` |
| `playwright` | `1.65.2` | `require('playwright/package.json').version`, asserted | `playwright.json` `version` | `6815b5e39456fffa275dc5f089ae44499707ca53bd402e0f1656f5dd5d508f77` |
| `config.display` | see below | transcribed from three receipts | `physical-display.json`, `browser-physical.json`, `refresh.json` | `bc744c15…185ec`, `364db4d6…b1a0ac`, `b324125c…a8532e` |
| `config.acceleration` | see below | transcribed | `acceleration.json` | `94d72700a3fe6857c81016c89669c26508e3830dd7680f386b6a4da350fe98da` |
| `config.power` | see below | transcribed | `power.json` | `526bdecb1cb80b74a492557ce9b6a81856bb2619efe972ff7d0faef8f306e7e2` |
| `config.gpu` | see below | transcribed | `host.json` `adapters`, `acceleration.json` `devicesSeenByBrowser` | `a072219c…ec3d`, `94d72700…98da` |
| `config.notes` | see below | transcribed | `host.json` all fields | `a072219c…ec3d` |
| `viewport` / `deviceScaleFactor` | `1440x900` / `1` | `fixture.json` | `viewport-emulated.json` confirms what that emulation reports | `e07978786547273bbbfac4245f19a68acd48c4e9e584e73760ffd1b27ee96c5a` |
| `source` | five harness digests | `hash(blobAt(head, name))` for each | — | computed |
| `world` | `a2649aae…af2bd6` | `hash(blob(fixture.world))`, equal to `fixture.json` `worldSha256` | — | computed |
| `original` / `transformed` | two digests | `closeup.js` at the engine pin, and its instrumented form | — | computed |

## The four transcribed strings, decomposed

### `config.display`

| Part of the string | Receipt | Receipt value |
|---|---|---|
| `1920x1080 at 96 dpi (100 percent scale)` | `physical-display.json` | `screenBounds 1920x1080`, `dpiScaling 96` |
| `BenQ GL2760` | `physical-display.json` | `monitorNames BenQ GL2760` |
| `32 bits per pixel` | `physical-display.json` | `bitsPerPixel 32` |
| `working area 1920x1032` | `physical-display.json` | `workingArea 1920x1032` |
| `screen 1920x1080` | `browser-physical.json` | `screen [1920,1080]` |
| `inner 929x917, outer 945x1012` | `browser-physical.json` | `inner`, `outer` |
| `devicePixelRatio 1, colour depth 24` | `browser-physical.json` | `devicePixelRatio`, `colorDepth` |
| `60.22, 59.56, 59.50 Hz` | `refresh.json` | three windows, `hz` |
| `median frame gap 16.7 ms` | `refresh.json` | all three `medianGapMs` |

The 1920x1080 appears twice on purpose: once from the operating system before any browser started, and once
from the browser with `viewport: null`. The two agree, which is the check ABACUS-F3 was missing.

### `config.acceleration`

| Part | Receipt |
|---|---|
| `ANGLE D3D11 on Intel(R) UHD Graphics 630 (0x00003E92), Direct3D11 vs_5_0 ps_5_0` | `acceleration.json` `renderer` |
| `WebGL 2.0 draw and readPixels returned the cleared colour (51,102,153,255)` | `acceleration.json` `version`, `pixel`, `drawWorked true` |
| `rasterization enabled, gpu_compositing enabled, webgl enabled` | `acceleration.json` `featureStatus` |
| `not software rasterization, no virtual display` | `acceleration.json` `devicesSeenByBrowser` shows no software-only path, `displayType ANGLE_D3D11` |

### `config.power`

| Part | Receipt |
|---|---|
| `Balanced (381b4222-f694-41f0-9685-ff5bb260df2e)` | `power.json` `schemeName`, `schemeGuid` |
| `AC overlay Max Performance Overlay (ded574b5-45a0-4f42-8737-46345c09c238)` | `power.json` `acOverlayName`, `acOverlayGuid` |
| `the slider sets the overlay and leaves the base scheme` | `power.json` `note`, and the GUID naming in `knownOverlays` |

### `config.gpu`

| Part | Receipt |
|---|---|
| `Intel(R) UHD Graphics 630 driver 31.0.101.2141 status OK, which is the adapter in use` | `host.json` `adapters[1]`, `acceleration.json` `renderer` |
| `Radeon RX550/550 Series driver 31.0.21924.61 status Error, not in use` | `host.json` `adapters[0]` |
| `Microsoft Basic Render Driver, not in use` | `acceleration.json` `devicesSeenByBrowser[1]` |

### `config.notes`

Every clause comes from `host.json`: `manufacturer`, `model`, `cpu`, `cores`, `threads`, `ramBytes`, `os`,
`nodeVersion`, `nodeExecutable`, `nodeExecutableSha256`, and the whole `session` object.
The Playwright clause comes from `playwright.json` `from`.

## Machine check, not by eye

A 28-row script compared the frozen manifest against these receipts and reported **28/28 PASS**, exit 0.
It checks the pin, the engine, the unqualified label, RAM, vCPUs, CPU model, both binary digests,
Playwright, the viewport and DPR, refresh 60, every decomposed part of the four transcribed strings, the
browser path and version, the session and remote-desktop fields, the world hash and the five source digests.

## Timestamps, and the gap between them

| Event | UTC |
|---|---|
| receipts collection start | `2026-12-11T05:46:54Z` |
| receipts collection end | `2026-12-11T05:47:19Z` |
| `verify-controls` PASS | immediately before the freeze |
| freeze start | `2026-12-11T05:47:49Z` |
| freeze end | `2026-12-11T05:47:55Z` |

Gap from the end of the receipts to the end of the freeze: **36 seconds**.
The receipts describe the host 36 seconds before the manifest was frozen. Nothing changed in between: no
setting was altered, and the freeze reads only the filesystem and the runtime.

## What this mapping does not prove

- It proves the manifest says what the receipts say. It does not prove the receipts describe the host at
  any moment other than when they were taken.
- `config.arm`, `config.headless` and `config.browserArgs` are choices, not measurements. They have no
  receipt because there is nothing to measure; `config.headless false` is corroborated by
  `foreground.json` showing a visible focused page.
- The manifest is a single line with no trailing newline, as `writeJson` writes it. That is the harness's
  format and I did not reformat it.
