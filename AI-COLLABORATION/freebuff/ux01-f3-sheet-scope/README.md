# UX01-F3 sheet-close assertions scoped to phone sizes (CLAUDE-R297)

The two phone sheet-close assertions in `tests/v_ux01_f3_viewfill.js` ran at every size, including 1280x800, where the World sheet stays open by design. They now run only when the page is portrait, and a desktop run logs that it skipped them. The phone assertions themselves are unchanged.

Counts, Windows, Node v26.15.0, Playwright 1.63.0, one run each:

- b4713b4, 430x932: 19 passed, 0 failed
- b4713b4, 390x844: 19 passed, 0 failed
- b4713b4, 1280x800: 11 passed, 0 failed (8 phone-only checks skipped)
- next/build-2 at the R297 scope commit, 430x932: 19 passed, 0 failed
- next/build-2 at the R297 scope commit, 390x844: 19 passed, 0 failed
- next/build-2 at the R297 scope commit, 1280x800: 11 passed, 0 failed (the same 8 skipped)

CLAUDE-R307: next/build-2 was first fast-forwarded to the audited Astro integration b4713b4, then this scope was applied on top as a cherry-pick. The probe text is identical to the one measured above.
