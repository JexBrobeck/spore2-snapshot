# THIRD-PARTY-NOTICES-001 — developer preflight

Format: `AI-COLLABORATION/DEVELOPER-PREFLIGHT-CHECKLIST.md` (DIR-D94). Docs only.

## 1. Identity

| | |
|---|---|
| Base | `ddc9503` (the FD-POST-01 merge; `9c17548` and `afc5fd6` verified ancestors) |
| Candidate | **`2b3f0df`** (`2b3f0dfcebd33b84c030213ffda7437b2affba59`) |
| Rebased | from `9c17548` onto `ddc9503` after FD-POST-01 merged; the document and check are unchanged by the move |
| Branch | `candidate/third-party-notices-001` |
| Working tree | clean at the candidate; this preflight is a docs commit on top |
| Build command | `node tests/serve.js` — not needed and not run: no game file is touched |

## 2. Change manifest

| File | Lines | Kind | Why |
|---|---|---|---|
| `THIRD-PARTY-NOTICES.md` | new, 90 | doc | the notice itself |
| `AI-COLLABORATION/preflight/third-party-notices-001/check-notices.sh` | new, 110 | evidence | the acceptance check |
| `…/checks.log` | new, 11 | evidence | candidate run, 10/10 PASS, exit 0 |
| `…/checks-neg.log` | new, 55 | evidence | three tampered clones, each exit 1 |
| `…/preflight.md` | new, this file | doc | submission |

`git diff --name-only ddc9503..2b3f0df` lists only the notice and the check script. No game source, stylesheet,
`index.html`, test, fixture or vendored byte is changed.

## 3. Protected files

Unchanged in the candidate: `sim.js`, `culture.js`, `saves.js`, `clock.js`, `frontdoor.js`, `index.html`, every
`*.css`, every `vendor/` byte, `tests/`, `reference/`, the fixtures, the thresholds and the save schema. The diff above
is the proof, not an assurance: it contains two documentation paths and nothing else.

## 4. Acceptance checks executed

```
bash AI-COLLABORATION/preflight/third-party-notices-001/check-notices.sh
```

| # | Assertion | Measured |
|---|---|---|
| 1 | notice present and not a stub | 90 lines |
| 2 | Three.js committed blob SHA-256 | `3e690ac7…f69ba6` (matches) |
| 3 | Three.js version marker `const t="160"` | present |
| 4 | `vendor/three/LICENSE` blob SHA-256 and MIT text | `852e0e86…ff271d`, "The MIT License" present |
| 5 | every file under `vendor/` named in the notice | 2/2 named |
| 6 | page requests exactly the two named families | Chakra Petch 500/600, IBM Plex Sans 400/500/600 |
| 7 | notice names both families and OFL 1.1 | present |
| 8 | no shipped file requests another origin | only `fonts.googleapis.com`; `www.w3.org/2000/svg` is a namespace |
| 9 | docs only over the base | only the notice and the preflight folder |

**10 PASS, 0 FAIL, exit 0.** Full output in `checks.log`.

## 5. Negative controls

A throwaway `git clone --shared` of the candidate was tampered with and committed, then checked (`checks-neg.log`):

| Tamper | Result |
|---|---|
| one comment appended to `vendor/three/three.module.min.js` | exit 1 — "three.js committed blob sha256 is `30138a76…`, expected `3e690ac7…`" |
| `<script src="https://cdn.example.com/x.js">` added to `index.html` | exit 1 — "unexpected external origin(s) … `https://cdn.example.com/x.js`" |
| `vendor/three/LICENSE` removed | exit 1 — licence hash is the empty hash and "The MIT License" is absent |
| unmodified clone | exit 0, ALL PASS — the check is not failing by default |

The docs-only assertion also fires on each tamper, as it should.

**One false positive found and fixed during preflight:** the first run flagged `http://www.w3.org/2000/svg%27` as an
external origin, because the favicon is a percent-encoded data URI. The allowlist now matches the namespace prefix.
This was a fault in the check, not in the product; it is recorded rather than quietly corrected.

## 6. Targeted regression

The claims the notice makes are re-derived rather than restated: blob hashes come from `git show HEAD:`, not the
working copy; the version marker is searched in the blob; the vendored licence is hashed and read. The font request is
read from `index.html`; the CSS custom-property use counts (51 `--display`, 22 `--body`) come from the shipped CSS.
No test suite was run: no executable behaviour changed, and this host has no Node.

## 7. Evidence

`AI-COLLABORATION/preflight/third-party-notices-001/`: `check-notices.sh` (the check), `checks.log` (candidate,
10/10), `checks-neg.log` (baseline plus three tampers), `preflight.md`. No screenshots; none are relevant to a docs
change.

## 8. Not checked

- The rendered page with Google Fonts available or blocked — not opened; the font claims come from the request line and
  the test harness's abort rule, not from watching a browser.
- The exact font files Google serves (they vary by user agent and can change); only the CSS request is pinned.
- The root `Spore 2 Planet Lab.zip` as a distribution artifact — it predates the 3D layer (160 files, no `vendor/`), so
  it is named as out of scope, not audited.
- Third-party material outside the build: `AI-COLLABORATION/renders/` contains captures and profiles from other work;
  they are not loaded by the page and were not inventoried.
- Privacy/consent: the notice states that the font requests expose IP and user agent; no consent gate was designed or
  tested.
- No legal review. The notice records licences and obligations; it is not a lawyer's opinion.

## 9. Known limitations

- **OFL 1.1 texts are not vendored.** No font file is distributed, so no font licence text ships; if the fonts are
  self-hosted later, the OFL text must travel with them and the notice says so.
- **Google Fonts cannot be pinned** the way `vendor/three` pins r160.
- **Windows checkouts:** `core.autocrlf=true` makes the working copies of the vendored files 6 and 21 bytes longer than
  the committed blobs; the check hashes the committed bytes and the notice tells a reader to do the same.
- **Scope is the shipped page** (`index.html` and what it loads). Repository-only material is named as such, not
  relicensed.

## 10. Findings

- No P0/P1/P2.
- **P3, recorded not fixed — the root archive is stale.** `Spore 2 Planet Lab.zip` holds 160 files and no `vendor/`
  directory, so it predates the 3D layer. It is not covered by the notice and should not be handed out as the current
  build.
- **P3, recorded not fixed — runtime font dependency.** Two requests to Google Fonts per page load expose the visitor's
  IP and user agent, and the page depends on a third party for its intended typography (the fallback is readable). A
  self-hosted subset would remove both; that is a product decision, not a docs change.
- The first-run false positive in §5 is closed inside the check.

## 11. Audit request

Read `ddc9503..2b3f0df` (one new document plus its check) and run
`bash AI-COLLABORATION/preflight/third-party-notices-001/check-notices.sh`. Please confirm: (a) every component the
shipped page bundles or loads is named, with the right licence and holder; (b) the vendored Three.js and its MIT text
are the bytes the notice describes; (c) no shipped file loads an unlisted origin; (d) the change is docs only. Out of
scope: the game's behaviour, browser rendering, legal sufficiency, the stale root archive, and the OFL texts that no
redistributed font file would require.
