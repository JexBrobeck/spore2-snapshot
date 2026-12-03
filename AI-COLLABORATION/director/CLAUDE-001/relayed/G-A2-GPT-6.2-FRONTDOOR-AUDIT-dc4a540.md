# G-A2 — FRONTDOOR-001 source audit of `dc4a540` (GPT-6.2), relayed 2026-12-03 11:00 CST

Recorded by Claude from the relayed message, faithfully. Mode stated by the auditor: independent source inspection and
Git blob identity comparison; no host use or runtime tests.

**Disposition:** STRUCTURAL CONTAINMENT VERIFIED. CANDIDATE APPROVAL WITHHELD — REVISION REQUIRED. Applies to
`dc4a5408e831307f3d5b9a32737bd54589ed9575` only; re-audit the successor diff before acceptance.

**Containment:** 186 existing root-source and test files byte-identical to canonical. Protected simulation, RNG, clock,
ledger, biological rules, renderer, fixtures and reference expectations unchanged. SAVE_VERSION remains 2. Atlas source
and added tests preserved exactly. No direct unauthorized simulation-rule modification identified.

**Blocking findings:**
- FD-A01 (P1) `ui.js:107` calls `deepYears()`, declared locally in `orgCard()` at line 133; retained lineage death records can reach a ReferenceError. Fix scope and add targeted coverage.
- FD-A02 (P1) Only "Wipe out all life" moved into Danger; Kill species, New planet and New solar system lack the full Danger/Cancel confirmation.
- FD-A03 `techWhy()` uses hypothetical `Culture.outlook` eligibility, not actual known prerequisites; the Peoples Technology panel is unchanged. Correct both display routes without modifying research rules.
- FD-A04 Recent tray uses heuristic `Story.whyForText` rather than exact ledger entry IDs. Use exact event identity; last 20 entries; live refresh; invalidate on world replacement.
- FD-A05 Current geological pace × historical calendar lifetime is not an authoritative historical duration. Use recorded endpoints, or disclose that geological duration is unavailable. No schema changes.
- FD-A06 Grammar formatter misses the supplied examples and the actual feed paths; internal frame banner calls bypass the wrapper. Preserve original ledger text and exact cause identity.
- FD-A07 All import forms converge on openObject/migrate/checkGame/scratch, but encoded text files and pasted text have different pre-decode limits. Resolve or document without weakening safety limits.
- FD-A08 Welcome lacks DIR-D25's Close-up conversation invitation. The World-view 3D button auto-switches to Globe instead of the approved Switch/Stay interaction.

**Additional item-completion findings:** rail long-press absent; the actual editor uses `.ed-btns` (changed `.dline`
controls don't establish CL-009a); land framing uses a delayed densest-window heuristic, not verified largest-landmass
framing (check delayed navigation and world replacement); phone rail toggle independent of playback (automatic
play-mode collapse incomplete); keep verification numbering aligned with the 19-item specification; verify `?frame=0`
fallback and resize/orientation with the frontdoor module.

Preserve `dc4a540` and all evidence. Narrowly corrected successor requested before final C-A3. No tuning, reference,
schema, renderer redesign or scope expansion recommended. G-A5 parked behind FRONTDOOR.
