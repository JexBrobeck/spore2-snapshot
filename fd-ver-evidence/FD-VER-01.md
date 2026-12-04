# FD-VER-01 qualification

Merged main is 9c17548ae26d0cf06ff28f275d94bbfb1a48294a. Base is 5011a3cdb8b1c3cf463a0aa8e23e1f124cb43ad5. Both were tested from clean isolated worktrees. Matched runs used Chrome, the same mature S2W text fixture, Surface view, DPR 1 at 1400×850 and DPR 2 at 400×850. Application code and reference expectations were untouched.

| Result | Check | Observation |
|---|---|---|
| PASS | Phone long-press labels | CDP touch input held each of ten visible and reachable tools for 575 ms. All ten showed the expected label and cleared it on touch cancellation. |
| PASS | Kill confirmation | Both widths showed the Kill species warning with Cancel focused. Cancel preserved the world and left Kill unarmed. Confirm armed Kill without changing species or deaths. The test then disarmed it, before any map action. |
| PASS | Import size boundary | A valid S2W payload padded internally to 49,999,999 and 50,000,000 ASCII bytes opened through both the pasted-string and Blob file paths with matching world hashes. Both rejected 50,000,001. This exercised the shared import API. |
| PASS | Desktop toast matrix | Plain and Why? banners in Map, Globe, Close-up, Solar system and Cells had zero geometric intersections with the sampled controls or Next card. |
| FAIL | Phone toast matrix, P3 | Both banner types intersected the Next card in all five views on both pins. The intersection was larger on merged main in all ten pairs, by 630–1,665 CSS px². No intersections with the sampled 3D or zoom controls. |
| FAIL | FD-POST-03, P3 | The underlying editor scrollbar-width change predates FRONTDOOR. Base uses stacked 241/256 px buttons with both x positions fixed at 22. Merged main uses side-by-side buttons. Roots → Stem moves Devolve from x145.5 to x153 as the pane gains 15 px. The exact horizontal shift is specific to the new layout. |
| FAIL | FD-POST-04, P3 | Next-card overlap has two results. Toast overlap predates FRONTDOOR (base and main 10/10). The default resting and playing advisory had no button intersections on base, while on main its top edge overlapped two location breadcrumb buttons by 1 px. The main-only open Tools rail also intersected Add life by 3 px. |
| PASS | Remaining model suites excluding knockouts | All 27 passed, with 473 passing assertions. The report carries forward prior results for the unchanged suites and reference checks. |
| FAIL | Full-tier knockouts | The corrected five-seed run completed with 30 passed and 16 failed. These are model calibration assertions. The merge has identical game and test source to the qualified candidate. Exact failure rows and raw seed results are preserved. |
| FAIL | BASELINE-001, inherited | The three preserved digest assertions expected 1738def7c7ddf5d5 and measured 58b00dc47b11db82. The issue stays open with no recut. |

The original rail-label harness assumed a data-label attribute and the initial import harness passed the result wrapper to the summary helper. Successful reruns used the real aria-label and compared the game object hashes. The base rejects S2W text supplied as file bytes, so matched UI setup used the shared pasted-string form. The matrix is a geometry check with representative plain and Why? banners through the app's normal banner function. The evidence does not imply every possible banner length was measured.

The first knockouts invocation failed while writing to the default C:\tmp raw-output path. The five-seed rerun used explicit workspace paths for both raw results and the report. The 16 failing assertions above come from the successful execution, separate from that infrastructure error.
