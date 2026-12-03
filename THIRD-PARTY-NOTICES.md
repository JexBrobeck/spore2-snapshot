# Third-party notices

**Scope:** the game build served from `index.html` in this repository (Spore 2 Planet Lab). This file names every
third-party component that build bundles or loads, with its version, licence and where the licence text lives.
**Reviewed against:** `9c17548` (the FRONTDOOR-001 merge), 3 December 2026.

## Bundled — shipped with the build, no network request

### Three.js r160

| | |
|---|---|
| Used for | the WebGL globe, solar system and surface close-up (`vis3d.js`, `vis3d-surface.js`, `vis3d-models.js`, `surface-sheet.html`) |
| Files | `vendor/three/three.module.min.js`, `vendor/three/LICENSE` |
| Version | r160 — the file contains `const t="160"` |
| Licence | MIT — full text in `vendor/three/LICENSE`, copyright © 2010–2023 three.js authors |
| Size / SHA-256 (committed bytes) | 670,681 bytes / `3e690ac7d180b0aadf0891bea39eec643e29e2d3e75c99b18689518665f69ba6` |
| `LICENSE` size / SHA-256 (committed bytes) | 1,081 bytes / `852e0e8699169bf9f6fdc6bda3e682d078dcbc738b5d33e74df594721bff271d` |
| Provenance | fetched once from `unpkg.com/three@0.160.0`, now served from this repository |
| Modified | no |

The page makes no request to unpkg or any other CDN for this file.

## Fetched at runtime — not redistributed with the build

Both families are requested by `index.html` from the Google Fonts CSS API
(`https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;600&family=IBM+Plex+Sans:wght@400;500;600&display=swap`);
Google serves the font files from `fonts.gstatic.com`. No font files are stored in this repository, so no font licence
text ships with the build.

### Chakra Petch — weights 500, 600

- Used for: display type, through the `--display` custom property (51 uses in the shipped CSS).
- Licence: **SIL Open Font License 1.1**. Copyright 2018 The Chakra Petch Project Authors
  (`github.com/m4rc1e/Chakra-Petch.git`); designed by Cadson Demak.

### IBM Plex Sans — weights 400, 500, 600

- Used for: body type, through the `--body` custom property (22 uses in the shipped CSS).
- Licence: **SIL Open Font License 1.1**. Copyright 2019 IBM Corp. All rights reserved; Copyright © 2017 IBM Corp.
  with Reserved Font Name "Plex".

Consequences of loading them at runtime:

- Two requests go to a third party when the page opens (the CSS, then the font files); the visitor's IP address and
  user agent are visible to Google.
- Offline or with the requests blocked, the page falls back to `Trebuchet MS` / `system-ui` and reads normally. That is
  the path the test suite exercises: `tests/serve.js` aborts `fonts.googleapis.com` and `fonts.gstatic.com`.
- If the fonts are ever self-hosted, or the build is distributed with the font files, the OFL 1.1 text must be
  included with them and this file updated.

## Not third-party

- All other game code and styling (`*.js`, `*.css`, `*.html`) is original to this project.
- The favicon is an inline SVG data URI drawn for this project; it is not an asset from a third party.
- The font fallbacks (`Trebuchet MS`, `system-ui`, `-apple-system`, `Segoe UI`) are system fonts, not distributed.
- The test tooling (`playwright`, `acorn`, a Chromium download) is installed by the tester, is not in this repository
  and is not part of the build.

## Repository-only third-party material (not shipped)

The images under `AI-COLLABORATION/reference/VISUAL-002-artistic-direction/` are publisher-owned screenshots kept as
internal visual reference. They are not part of the build, are not licensed to this project, and must not be copied
into the game; that folder's `README.md` says the same.

## Verifying this file

```
bash AI-COLLABORATION/preflight/third-party-notices-001/check-notices.sh
```

The check compares the committed blobs (not the working copy) against the hashes above, requires every file under
`vendor/` to be named here, requires each font family the page requests to be named here, and fails if any shipped
file requests an origin other than `fonts.googleapis.com` (the SVG namespace `www.w3.org/2000/svg` and the
user-supplied voice URL placeholder in `frame.js` are not requests).

On Windows with `core.autocrlf=true`, the working copy of the vendored files is a few bytes longer than the committed
blob (6 bytes for the minified module, 21 for the licence). Always hash the committed bytes:
`git show HEAD:vendor/three/three.module.min.js | sha256sum`.

## Known gaps

- The OFL 1.1 texts are not vendored, because the font files are not distributed. Their canonical texts are at
  `openfontlicense.org` and on each family's Google Fonts licence page.
- The exact font files Google serves can change without notice; the CSS API cannot pin them the way `vendor/three`
  pins r160.
- The root archive `Spore 2 Planet Lab.zip` is older than the 3D layer: it holds 160 files and no `vendor/` directory
  (checked 3 December 2026). This notice describes the source tree, not that archive.
- Only the shipped page was inventoried. Development and evidence folders (`tests/`, `AI-COLLABORATION/`) may contain
  other third-party material; nothing there is loaded by the build.
