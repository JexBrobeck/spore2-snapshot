# VISUAL-002 artistic direction — reference images and assessment

Captured **2026-11-30** from twenty shared ChatGPT links supplied by the Interim Director together with the C1 artistic
assessment. Each link was a single shared image; share links are external and can be revoked, so the images are stored
here with their SHA-256 in `MANIFEST.json` and listed in `INDEX.md`.

## What these are

The reference images attached to the assessment: stylised low-poly nature, fungal, creature and alien-environment packs,
plus a few articles. They are **inspiration and calibration** for the direction the game should take — not C1 output.

## What these are not

- **Not the C1 specimen captures.** Those are the twelve morphology-sheet renders, held by Codex
  (`VISUAL-002-M1-EVIDENCE.md` §10).
- **Not acceptance criteria.** The scores in `ASSESSMENT-INTERIM-DIRECTOR.md` are explicitly subjective.
- **Not art to ship.** Every image belongs to its publisher. Nothing here may be copied into the game as an asset; the
  files exist only as visual reference.

## Contents

| File | What it is |
| --- | --- |
| `ASSESSMENT-INTERIM-DIRECTOR.md` | the C1 artistic assessment, verbatim as relayed |
| `ASSESSMENT-SCREENSHOTS-2026-11-30.md` | the later screenshot-based assessment and its visual development candidates; no images captured with it |
| `INDEX.md` | the twenty images with source title, share link and size |
| `MANIFEST.json` | the same, plus capture date and SHA-256 per file |
| `NN-<source-title>.jpg` | the images themselves, in the order supplied |

## Integrity

`MANIFEST.json` records each file's SHA-256 at capture. To check a file:

```
shasum -a 256 *.jpg
```

and compare against the `sha256` field for that file. Any mismatch means the file changed after capture.

## Use at M4

The Interim Director's instruction is to re-render the same twelve specimens under identical conditions once M4 is
complete, and judge progress against these references and the before-transformation captures. Nothing in this folder
authorises M2–M6 work.
