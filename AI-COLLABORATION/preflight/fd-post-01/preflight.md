# FD-POST-01 — developer preflight

Format: `AI-COLLABORATION/DEVELOPER-PREFLIGHT-CHECKLIST.md` (DIR-D94). **Not submitted for audit** — held until the
Director's merge call.

## 1. Identity

| | |
|---|---|
| Base | `e2e2405` (`e2e24055c56942f9c940f5ad69576a94a8386364`) |
| Candidate (code) | **`59894be`** (`59894be95643d47450145b862c61d5799aa7c921`) |
| Branch | `candidate/fd-post-01` |
| Working tree | clean at the code commit; this document is a docs-only commit on top |
| Build command | `node tests/serve.js` — **not run** for this candidate (no Node on the host, and browser execution is Codex's machine) |

## 2. Change manifest

| File | Lines | Kind | Why |
|---|---|---|---|
| `frontdoor.js` | +1 / −1 | code | the `tidy` built-a rule matches both capitalisations |
| `AI-COLLABORATION/preflight/fd-post-01/check-tidy.js` | new, 60 | preflight evidence | the auditor's table, run in plain JS against the shipped formatter |

Nothing else. `git diff --stat e2e2405..59894be` is one file, one line, plus the new preflight folder.

## 3. Protected files

`git diff --name-only e2e2405..59894be` lists only `frontdoor.js` and the preflight script. Unchanged: `sim.js`,
`culture.js`, `saves.js`, `insight.js`, `frame.js`, `ui.js`, `frontdoor.css`, `tests/`, `reference/`, every fixture and
every threshold. No simulation rule, RNG draw, save-schema field or reference expectation is touched; the change is one
regular expression inside a display formatter.

## 4. Acceptance checks executed

The auditor's table, run against the shipped `tidy` (extracted from `frontdoor.js`, not copied):

```
bun AI-COLLABORATION/preflight/fd-post-01/check-tidy.js
```

| Case | Expected | Measured |
|---|---|---|
| `Built a storage pits` | `Built storage pits` | `Built storage pits` |
| `Hykormar built a storage pits` | `Hykormar built storage pits` | `Hykormar built storage pits` |
| `Built a harbour` | unchanged | unchanged |
| `Hykormar built a harbour` | unchanged | unchanged |

**13 passed, 0 failed, exit 0.** Full output in `checks.log`. The check also passes `null → ""` and keeps the verb's
case, so a sentence-initial `Built` stays capitalised and a mid-sentence `built` stays lowercase.

## 5. Negative controls

- `Built a harbour` / `Hykormar built a harbour` — untouched (one word, so the two-word plural shape cannot match).
- `Built a granary` — untouched (singular; the rule is not "drop any article").
- `They built a harbour wall` — untouched (second word is not a plural).
- **Test validity:** the same table against the base build (`GAME=/tmp/fd-base`, `checks-base.log`) **fails exactly one
  case** — the lowercase town sentence — and passes the other twelve. The check therefore detects the defect it claims
  to fix, and nothing else in the table was already broken.

## 6. Targeted regression

The formatter's other rules, five checks in the same run, all pass: duplicate `Place: Place:` → `Place:`, `in 1 years`
→ `in 1 year`, `Gripper galkorholm grew into a village` → `Galkorholm grew into a village`,
`Gripper (land omnivore) Drator grew into a village` → `Drator grew into a village`, and `… an idea of their own took
hold` → `The … had an idea of their own`. Call sites (`frame.js` banner, `ui.js` why feed and found feed, `frontdoor.js`
tray) are unchanged and read `window.__tidy`, whose signature and output shape are the same.

## 7. Evidence

`AI-COLLABORATION/preflight/fd-post-01/`: `check-tidy.js` (the harness), `checks.log` (candidate, 13/13),
`checks-base.log` (base build, 1 failure — the defect), `preflight.md` (this file). No screenshots: none were taken.

## 8. Not checked

- The rendered tray, banner and feeds in a browser — **not run**; the rule is exercised directly, the page is not.
- A fixture world (`mature`, `wartorn`) with a real lowercase entry through `Ledger.entries` — not executed.
- The full model tier and the page tier — not run; out of scope for a one-line formatter change.
- Whether the simulation emits any *other* malformed built-a sentence (e.g. a plural the rule does not describe).

## 9. Known limitations

- Runtime is the Freebuff-bundled **Bun 1.4.2**, not Node: the host has no `node`. The script is plain CommonJS and
  uses nothing Bun-specific; the only Bun-dependent part is `new Function`, which both provide.
- The harness locates the formatter by the markers `const tidy = ` … `window.__tidy = tidy;` and fails loudly if either
  moves. It tests the shipped text, but a large refactor of that function would need the extraction updated.
- The rule is deliberately narrow: two lowercase words, the second ending in `s`. It will not fix a plural that is a
  single word (`built a granaries`) or one whose second word does not end in `s`. Widening it further would start
  touching correct sentences ("built a harbour"), which the table forbids.

## 10. Findings

- **FD-POST-01, P3, fixed here** (display wording; recorded ledger text untouched).
- No P0/P1/P2 found. The narrowness above is a deliberate limitation, not a defect, and is stated for disposition.

## 11. Audit request (when called)

Read `e2e2405..59894be` — one changed line plus the preflight script — and run
`bun AI-COLLABORATION/preflight/fd-post-01/check-tidy.js`. Please confirm: (a) the table's four cases behave as
specified, (b) `built a harbour` is untouched, (c) no protected file or recorded text is modified, and (d) the rule is
no wider than the two-word plural shape. Out of scope: browser rendering, simulation behaviour, the rest of FRONTDOOR.
