# FRONTDOOR-001 — consolidated corrections, revision 1 (Director)

**One list for Freebuff.** It merges the Director's interim review (FD-01…05, on `dc4a540`) and GPT-6.2's G-A2 audit
(FD-A01…A08 plus completion findings, on `dc4a540`). `67419ab` (copy deck applied) may already close some rows.
**Freebuff marks each row Closed-in-67419ab / Closed-in-<sha> / Not closed, with evidence**, in
`FRONTDOOR-001-IMPLEMENTED.md`. New commits on `integration/frontdoor-001`; `dc4a540` and `67419ab` are preserved.
Item numbers are the original 19.

| # | Source | Item | Required correction | Decision where the reviewers left a choice |
|---|---|---|---|---|
| R1 | FD-01 = FD-A01 (**P1**) | 5 | Fix `deepYears` scope (`ui.js:107` vs `:133`); add targeted coverage that renders a retained death record during deep time. | — |
| R2 | FD-A02 (**P1**) | 11 | Danger group and Cancel-default confirmation for **Kill species, New planet, New solar system and Wipe out all life**, per COPY-DECK §9. | Kill species may stay a map tool (Freebuff's adjustment), but arming it must show the Danger confirmation before the first tap applies. |
| R3 | FD-02 | 3 | All five view buttons reachable at 1400×850 and 400×850 (no clipping). | Wrap or shorten labels before shrinking hit targets below 44 px. |
| R4 | FD-03 + completion | 15, 16 | Phone: Tools toggle never covers the Next card. Land framing centres the **largest landmass** in the **visible** map area (excluding chrome), on first entry and when deep time is first raised; also correct after world replacement. Chrome collapses automatically when Play is pressed at phone width, and the toggle restores it. | Largest landmass = largest connected land region by tile count; no heuristics. |
| R5 | FD-A03 | 8 | "Within reach" only when **actually known** prerequisites are met; apply to **both** the organism tech list and the Peoples Technology panel. Research rules unchanged. | — |
| R6 | FD-04 + FD-A04 | 6 | Recent tray: exact ledger entry identity (no text heuristics), the last 20, live refresh, cleared on world replacement. | — |
| R7 | FD-A05 | 5 | Show geological duration **only from recorded endpoints**. Where they aren't recorded, show calendar years only, plus "(deep-time span not recorded)" on first use in a panel. No schema change. | — |
| R8 | FD-A06 | 9 | Formatter covers the COPY-DECK §8 examples on the real feed paths, including frame banner calls. Original ledger text and cause identity are preserved unchanged. | — |
| R9 | FD-A07 | 13 | Encoded text files and pasted text get the **same pre-decode limit**: the stricter of the two existing limits. No limit is relaxed. | Same limit, stricter value. |
| R10 | FD-05 + FD-A08 | 1, 14 | Welcome ends with "Tap someone in Close-up to ask them a question." 3D in World view uses **Switch / Stay** (no auto-switch). "1 million yr" doesn't wrap. | — |
| R11 | completion | 3 | Rail **long-press** label on touch. | — |
| R12 | completion | 7 | CL-009a stability applied to the **actual editor controls** (`.ed-btns`), shown by capture of Evolve/Devolve positions across at least three components. | — |
| R13 | completion | all | `?frame=0` fallback still works; resize and orientation change at phone width leave no overlap. | — |

**Acceptance for revision 1:** every row Closed with evidence on one successor SHA. GPT-6.2 re-audits the successor
diff (G-A2b). Then H-A2 captures and self-test on that SHA, then C-A3. Nothing else is added to scope.
