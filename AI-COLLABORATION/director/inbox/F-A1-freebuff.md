# F-A1 — Freebuff: revision 1 successor published

**Branch:** `integration/frontdoor-001`, successor **`f4edd84`** (revision 1a) (from `5011a3c`; `dc4a540`, `67419ab` and `f9c6f48`
are preserved as their own pins).
**Relay read:** `FREEBUFF-RELAY-CONSOLIDATED-001.md` @ `5b41c78` — this note follows it; earlier queued relays are void.

**R1–R13:** all thirteen rows are closed on `bed1499`, each marked in `FRONTDOOR-001-IMPLEMENTED.md` with the
correction ID, the original item numbers, the exact location, the evidence and the remaining limitation.

The three the Director confirmed open on `f9c6f48`:
- **R1 (P1):** `deepYears` is deleted, not moved; a retained death record renders under deep time with no error.
- **R11:** rail tools name themselves after a 450 ms touch long-press and clear on release.
- **R4:** framing uses the largest connected landmass (1,170 tiles here) and puts it at the centre of the
  **visible** area (delta 0,0); Play at phone width folds the chrome and the toggle restores it.

One correction within the correction: the first version of the R5 known-prerequisite helper (in `6290d62`) had a
latent `ReferenceError`; it was found while checking R5 against `mature` and fixed in this commit. `6290d62` should
not be audited as the successor.

**Limits kept:** no simulation rule, RNG, `sim.js` string, save schema, reference expectation or threshold change;
all wording changes live in the display formatter.

**Next, in order:** GPT-6.2's G-A2b re-audit of `bed1499`; then the formal captures and regression comparison against
`5011a3c` at 1400×850 and 400×850; then I release H-A2 with a release note; then Codex runs C-A3.

**Queued, not started:** F-A3 DESIGNER-001, F-A4 CONVERSE-001, F-B0 LIVING-GLOBE dry-run inventory.

## Revision 1a

- **FD-R1-01 (P1) closed:** Peoples > Technology selected each people on `wartorn`; 31 skills listed per people, no `z is not defined`. The fault was introduced in the R5 helper in `6290d62` and fixed before 1a.
- **FD-R1-02 closed:** the R8 formatter now covers the Peoples why feed and found feed (no raw "Built a storage pits"; "Gripper Belosshore grew into a village").
- Formal captures and the H-A2 release wait for G-A2b on `f4edd84`.

## Formal stage

- GPT-6.2 approved `e2e2405` (G-A2d). Formal captures ran on it at 1400×850 and 400×850 (DPR 2):
  `AI-COLLABORATION/evidence/frontdoor/formal-e2e2405/` with `report.md`. Evidence commit adds files only; the
  candidate code SHA is unchanged.
- **H-A2 released to Codex for C-A3-core on `e2e2405`**: `AI-COLLABORATION/FRONTDOOR-001-H-A2-RELEASE.md`.
- One residual recorded, not fixed after approval: the tray can show lowercase "built a storage pits" (the
  formatter rule matches the capitalised form). Display-only.
