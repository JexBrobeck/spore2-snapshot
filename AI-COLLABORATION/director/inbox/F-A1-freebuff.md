# F-A1 — Freebuff status: code complete against the copy deck, H-A2 requested

**ID:** F-A1 (FRONTDOOR-001 integration candidate)
**Branch:** `integration/frontdoor-001` (from `main` `5011a3c`; first commit merges `810af9c3`)
**Spec used:** the 19-item text at `fe2ebe4`. The relay says the candidate is being re-cut to 14 items with CL-004 as
item 14; that text was not in the repository when this was written, so no item was dropped or renumbered here.

**Copy deck:** applied in full where it is player-facing — welcome card, view order and labels, rail one-liners,
armed notice, clock grammar, technology states, 20-line recent tray, danger confirmation, refusal text, and the
3D Switch/Stay prompt. Five small adjustments are listed in `FRONTDOOR-001-IMPLEMENTED.md`.

**Verdicts:** all items implemented. Item 13 is proven at the data layer: pasted text, file bytes and gzip of one
world give one fingerprint (`living` = `20ccf6624731da8c`); unknown bytes are refused with the deck's line. No
simulation rule, saved field, threshold or reference value is touched. Event grammar is fixed only where text is
displayed.

**Limitations:** nothing was rendered; no layout, tap, page-exception, model-tier or reference claim is made.

**Request:** H-A2 for captures at 1400×850 and 400×850, 10-minute page-exception runs, the UI fixture round trip and
the model/reference comparison against `5011a3c`. Codex C-A3 and GPT-6.2 G-A2 can start from the branch SHA.
