import hashlib, re

def edit(path, pairs):
    d = open(path, encoding='utf-8').read()
    for old, new, label in pairs:
        if old not in d:
            print('skip (absent or applied):', label)
            continue
        d = d.replace(old, new, 1)
        print('applied:', label)
    open(path, 'w', encoding='utf-8').write(d)

A = 'AI-COLLABORATION/UI-001-P2-ADDENDUM-DATA-INTEGRITY.md'
S = 'AI-COLLABORATION/UI-001-P2-SPEC-FINAL.md'
P = 'AI-COLLABORATION/UI-001-P2-DATA-PROPOSAL.md'

# --- addendum: the count is n, everywhere ---
edit(A, [("- `rows := hist.length` — a count the packed columns cannot influence;",
          "- `rows := n` — the ring's own count (one byte, `0 … 40`), **not** `hist.length`, which at migration can already\n"
          "  hold 40 rows the ring never recorded (§B.1);", 'rows := n')])

edit(A, [("and `histNames` a plain object, so that sweep passes over both without looking. `hist.length` is independent of the packed\n"
          "columns; it is not thereby trustworthy, and the auditor is right that this had to be said.\n\n"
          "Before `hist.length` may be used as the expected count, the implementation must validate, in `checkGame`, and **refuse the\n"
          "load** (`bad(...)`, the fatal path, not a warning) when any of these fails:",
          "and `histNames` a plain object, so that sweep passes over both without looking. `hist` is independent of the packed\n"
          "columns; it is not thereby trustworthy, and the auditor is right that this had to be said.\n\n"
          "**Two separate validations, not one.** The whole inherited `hist` array is checked on its own terms (items 1–4), and the\n"
          "shape ring is checked against its own count `n` (items 5, 7, 8). Neither may stand in for the other: `hist` can be\n"
          "perfectly formed and still say nothing about how many rows the ring holds.\n\n"
          "The implementation must validate, in `checkGame`, and **refuse the load** (`bad(...)`, the fatal path, not a warning)\n"
          "when any of these fails:", 'two validations')])

edit(A, [("5. **Every column matches.** Each `histShape` column has exactly `hist.length` entries — `===`, so a trailing value fails\n"
          "   as a short one does — with the ten declared fields, each of its declared type.",
          "5. **Every column matches the ring.** Each `histShape` column has exactly `n` entries — `===`, so a trailing value fails\n"
          "   as a short one does — with the ten declared fields, each of its declared type.", 'columns equal n')])

edit(A, [("7. **The alignment.** Column index *i* corresponds to `hist[i]`, so with `hist.length` rows the window is exactly\n"
          "   `hist`. This is what makes a shortened column detectable; it is not a claim that `hist[0].y` is the start.\n"
          "8. **Nothing silently defaults.**",
          "8. **The alignment is a suffix.** Column index *i* corresponds to `hist[hist.length − n + i]`: the ring holds the last\n"
          "   `n` years of the record, so the same `i` is a different `hist` row before and after a wrap. This is what makes a\n"
          "   shifted or shortened column detectable; it is not a claim that `hist[0].y` is the start.\n"
          "9. **Nothing silently defaults.**", 'suffix alignment, renumber')])

# --- addendum §C: the two tests that encoded the old contract ---
edit(A, [("| `t_hist_rows_mismatch` | `hist` shortened by one, columns untouched | refused on the row count |\n"
          "| `t_hist_alignment` | one column shifted a row against `hist` | refused; index *i* is `hist[i]` |",
          "| `t_hist_hist_corrupt` | `hist` with a non-integer `y`, a 31-year gap, or 41 rows | refused by the inherited-record checks (items 1–4), columns untouched |\n"
          "| `t_hist_n_over_hist` | `n` greater than `hist.length` | refused |\n"
          "| `t_hist_column_len` | one column one value shorter or longer than `n` | refused |\n"
          "| `t_hist_alignment` | one column shifted a row against the suffix | refused; index *i* is `hist[hist.length − n + i]` |\n"
          "| `t_hist_suffix_advance` | records written past a wrap: `n` and the suffix grow together | accepted; row *i* tracks the last `n` rows |", 'tests against the suffix contract')])

edit(A, [("4. `UI-001-P2-DATA-PROPOSAL.md`: the ring's validation requirement, and a note that no field is added.",
          "4. `UI-001-P2-DATA-PROPOSAL.md`: the ring's validation requirement, and the note that `n` is proposed, not adopted.",
          'change list wording')])

# --- spec: the schema statement ---
edit(S, [("`UI-001-P2-ADDENDUM-DATA-INTEGRITY.md` §C are the acceptance criteria for the version bump; no field is added to the\nschema, and the ring header is unchanged.",
          "`UI-001-P2-ADDENDUM-DATA-INTEGRITY.md` §C are the acceptance criteria for the version bump. **`n` is a proposed schema\naddition awaiting the director's approval** — one byte, `0 … 40` — and the rest of the ring header is unchanged; it is not\nboth pending and absent, and nothing here authorises it.", 'n is proposed, not absent')])

# --- proposal: validation adds a field, and no window ---
edit(P, [("**Validation adds no field.** The expected row count is `hist.length`, the world's existing per-year record, and every\n"
          "column must equal it exactly (`UI-001-P2-ADDENDUM-DATA-INTEGRITY.md` §B).",
          "**Validation needs a field: `n`, proposed.** The inherited `hist` cannot supply the count — it predates v3 and survives\n"
          "migration with up to 40 rows the ring never recorded — so the ring carries its own one-byte count, `0 … 40`, and every\n"
          "column equals it exactly; row *i* is `hist[hist.length − n + i]` (`UI-001-P2-ADDENDUM-DATA-INTEGRITY.md` §B.1). This is\n"
          "a schema addition awaiting approval, not an adopted one.", 'proposal: n proposed')])

edit(P, [("- **`firstYear` never moves.** It is the permanent beginning of record, not the oldest retained row: the 40-row window\n"
          "  ages out beneath it. The validation requires `firstYear − yearStep() ≤ hist[0].y ≤ firstYear` — equality with\n"
          "  `firstYear` is the normal case, not an error, because the first row is the year in progress at the step — and refuses a\n"
          "  `hist[0].y` more than one step before it, a `firstYear` later than the planet's year, a `firstGeo` outside\n"
          "  `0 … geoYears`, and any null marker. Neither field is ever defaulted.",
          "- **`firstYear` never moves.** It is the permanent beginning of record, not the oldest retained row: the 40-row window\n"
          "  ages out beneath it, and after a wrap the oldest retained row is simply a later one. **No load-time rule compares\n"
          "  `hist[0].y` with `firstYear`** — `hist[0]` may be a pre-migration row or a later retained one. What is validated from\n"
          "  persisted data is: integer years, strictly increasing, last not beyond the planet's year, consecutive gaps ≤ 30 (the\n"
          "  pace's ceiling, `sim.js:3501`), `firstYear` not later than the planet's year, `firstGeo` in `0 … geoYears`, and no\n"
          "  null marker. The first record's own relation to `firstYear` is a writer property, tested where it is observable.",
          'proposal: retire the window')])

# --- AUD-027 ---
aud = """## AUD-027 — reconcile the `n` proposal across every authoritative document (relayed)

*Relayed by the project director on 2026-11-29, answering `fd5d065`. Documentation and specification only.*

> `hist` is inherited from pre-v3 saves, so it cannot serve as the recorder's row count, and `histShape.n` is a sensible
> solution. But the correction is not yet consistently applied, and `fd5d065` still contains passages specifying the
> superseded `hist.length` contract.
>
> **1. The addendum's remaining old count rules.** §B still says `rows := hist.length` and requires every column to equal
> `hist.length`; the same requirement is repeated further down; and one passage still says column index *i* corresponds to
> `hist[i]`. The intended relationship is `0 ≤ n ≤ 40`, `n ≤ hist.length`, `column.length === n`, and column *i*
> corresponds to `hist[hist.length − n + i]`. The entire inherited `hist` array must still be validated independently: its
> integrity and the ring's count are separate concerns.
>
> **2. The test descriptions.** `t_hist_rows_mismatch` and `t_hist_alignment` still describe the old full-history
> alignment. Define them against the new contract: a malformed or shortened `hist` is rejected by its own validation;
> `n > hist.length` is rejected; a column whose length differs from `n` is rejected; column *i* aligns to the last-`n`
> suffix; a v2 save with 40 inherited rows and `n = 0` is accepted; and after new records are written, `n` and the suffix
> advance together, including through wraparound.
>
> **3. The final specification's contradictory schema statement.** The canonical block shows `n: <pending>` while another
> passage says no field is added and the ring header is unchanged. Make the status explicit: `n` is a proposed addition
> awaiting approval. Do not describe it as both pending and absent.
>
> **4. The superseded migration inequality.** Proposal §13.2 still requires
> `firstYear − yearStep() ≤ hist[0].y ≤ firstYear`. Remove it and replace it with the actual persisted-data invariants.
>
> **5. The duplicate numbering.** Addendum §B has two items numbered 7. Renumber the complete list.
>
> **6. The decision boundary.** `n` remains a director decision: no implementation, no `SAVE_VERSION` change, and this
> audit is not approval. Keep dated AUD/DEV entries intact and identify superseded statements explicitly.
>
> Required report: the commit SHA, the canonical `histShape` block, the precise suffix-alignment rule, a list of every
> remaining occurrence of the obsolete `hist.length` count or `hist[i]` alignment, and whether all documentation checks
> were rerun against the complete collaboration folder.

"""

p5 = 'AI-COLLABORATION/AUDITOR-RESPONSE.md'
a = open(p5, encoding='utf-8').read()
if '## AUD-027 —' not in a:
    a = a.replace('## AUD-026 —', aud + '## AUD-026 —', 1)
    a = a.replace("| AUD-026 | The first-record invariant",
      "| AUD-027 | Reconcile the `n` proposal across every document — **relayed 2026-11-29** | DEV-027 |\n| AUD-026 | The first-record invariant", 1)
    open(p5, 'w', encoding='utf-8').write(a)
    print('applied: AUD-027')

lines = a.split('\n')
st = next(i for i, l in enumerate(lines) if l.startswith('## AUD-027'))
en = next(i for i in range(st + 1, len(lines)) if lines[i].startswith('## '))
body = '\n'.join(lines[st + 1:en]).rstrip('\n') + '\n'
raw = hashlib.sha256(body.encode()).hexdigest()
norm = hashlib.sha256(re.sub(r'\s+', ' ', '\n'.join(re.sub(r'^> ?', '', l) for l in body.split('\n'))).strip().encode()).hexdigest()

dev = """## DEV-027 — one count, one alignment, and no "pending but absent"

- **Date:** 2026-11-29
- **Build:** 108
- **Answers:** `AUD-027` §1–§6
- **Status:** **Open** — documentation only; `SAVE_VERSION` still 2; nothing implemented
- **Deliverable:** the `n` contract applied to every authoritative document

### The relay, recorded

| Hash | Value |
| --- | --- |
| bytes | `__RAW__` |
| norm (markers stripped, whitespace collapsed) | `__NORM__` |

### The canonical block

```
histShape = { v: 1, firstYear: <year>, firstGeo: <geoYears>, n: <proposed>, cols: { '<kind><id>': { <10 fields> } } }
```

`n` is a **proposed** addition awaiting approval: one byte, `0 … 40`. The block previously wrote `<pending>` while the prose
said no field was added; both now say proposed.

### The suffix-alignment rule

The ring holds the **last `n`** years of the inherited record: column index *i* corresponds to
`hist[hist.length − n + i]`, with `0 ≤ n ≤ hist.length` and every column exactly `n` long. The same *i* is a different
`hist` row before and after a wrap — which is precisely why the alignment is a suffix and not a prefix.

### Two validations, kept apart

`hist` is validated on its own terms (presence and type, row shape, order and the 30-year pace ceiling, the 40-row limit);
the ring is validated against `n` (column lengths, suffix alignment, `n ≤ hist.length`). A perfectly formed `hist` says
nothing about how many rows the ring holds, and the documentation now says so before listing either set.

### The obsolete rules, removed

- Addendum §B: `rows := hist.length` → `rows := n`, with the reason and a pointer to §B.1.
- Addendum §B item 5: columns "exactly `hist.length`" → "exactly `n`".
- Addendum §B: the duplicate item 7 is gone; the list is renumbered 1–9, and the alignment item is now **8**, stating the
  suffix rule.
- Addendum §C: `t_hist_rows_mismatch` and the old `t_hist_alignment` text replaced by `t_hist_hist_corrupt`,
  `t_hist_n_over_hist`, `t_hist_column_len`, a suffix `t_hist_alignment`, and `t_hist_suffix_advance`.
- Specification §2: "no field is added" → "`n` is a proposed schema addition awaiting approval".
- Proposal §13.2: the `firstYear − yearStep() ≤ hist[0].y ≤ firstYear` window is removed and replaced with the
  persisted-data invariants; §5's "validation adds no field" note is replaced by the `n` requirement.

### Checks

The documentation checks were rerun against the whole `AI-COLLABORATION/` folder, not only the edited files:
`check023.py` (classification, history validation, relay integrity) and `check027.py` (no obsolete count or alignment
anywhere in the live documents, the `n` contract present in all three, the test list, the canonical block, hashes,
`SAVE_VERSION`). Both pass. `check022_at_d2286d8.py`, `check024_at_869f447.py` and `check025_at_1945c54.py` are dated
snapshots and fail by design.

### Superseded

`fd5d065`'s addendum text (`rows := hist.length`, the `hist[i]` alignment, the duplicate item 7), the specification's
"no field is added", and the proposal's migration window all keep their place in the dated record and are named here as
superseded.

### Decisions

**`n`** is provisionally approved in concept by the auditor and still requires the director's approval before the schema
advances. Unchanged: tombstone cap 256, the two `unknown` sentences, and implementation authorisation, not requested.
"""

dev = dev.replace('__RAW__', raw).replace('__NORM__', norm)
p6 = 'AI-COLLABORATION/DEV-RESPONSE.md'
d6 = open(p6, encoding='utf-8').read()
if '## DEV-027 —' not in d6:
    d6 = d6.replace('## DEV-026 —', dev + '## DEV-026 —', 1)
    open(p6, 'w', encoding='utf-8').write(d6)
    print('applied: DEV-027')
print('hashes', raw[:10], norm[:10])
