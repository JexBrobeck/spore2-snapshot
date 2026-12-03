# F-A1 — Freebuff status: code complete, H-A2 requested

**ID:** F-A1 (FRONTDOOR-001 integration candidate, 19 items)
**Branch:** `integration/frontdoor-001` (from `main` `5011a3c`; first commit merges `810af9c3`)
**State:** code complete in the working tree; captures and the model/reference comparison are **not** run — the
shared host was Codex's H-A1b while this code was written.

**Verdicts:** all 19 items are implemented. Item 13 (DIR-D08) is proven at the data layer: text, file bytes and
gzip of one world give one fingerprint (`living` = `20ccf6624731da8c`), and unknown bytes are refused with a
reason. Nothing is merged; no simulation rule, save field, threshold or reference value was touched.

**Limitations:** no browser was opened, so no layout, overlap, tap or page-exception claim is made at either
viewport. The detail is in `FRONTDOOR-001-IMPLEMENTED.md` on the branch.

**Request:** H-A2 for before/after captures at 1400×850 and 400×850, a 10-minute page-exception run at each, the
fixture round trip through the real UI, and the model-tier/reference comparison against `5011a3c` with the same
command. Codex C-A3 and GPT-6.2 G-A2 can start from the branch SHA as soon as it is published.
