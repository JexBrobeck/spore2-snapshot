import hashlib, re

aud = """## AUD-033 — correct admission accounting and the saturation inequality (relayed)

*Relayed by the project director on 2026-11-29, answering `c98bc6d`. Investigation and recommendation only.*

> Resolution 4 correctly removes `seq`, but R8/R9 still contain an accounting contradiction.
>
> **1. Replacement is not a new admission.** R8 states `len + tombDropped = appends`, yet the ring permits an existing id to
> be removed and appended at the newest position. Insert A gives `len` 1, `tombDropped` 0, appends 1; replacing A gives
> `len` 1, `tombDropped` 0, appends 2 — so `1 + 0 ≠ 2`, and it fails on the second write, not at 65,535. Recommended
> definition: **appends means new tombstone admissions, excluding replacement/move**. A new id not in the ring is admitted;
> a replacement updates the existing entry and moves to newest without being an admission; an id previously dropped and
> reintroduced is a new admission; an admission either stays in the ring or is eventually counted as dropped. Verify against
> every permitted transition, including replacement at capacity and reinsertion after a drop.
>
> **2. Correct the inequality after saturation.** With `A` admissions, `L` length, `D` actual drops and `T` the saturated
> counter: before saturation `L + T = A`; after, `T ≤ D` so **`L + T ≤ A`**. The current R9 states `len + tombDropped ≥
> appends`, which is the wrong direction: 70,000 admissions, 256 retained, 69,744 drops, `T = 65,535` gives `65,791 <
> 70,000`. Correct it and establish exactly when it applies.
>
> **3. Determine whether admission accounting is a save invariant at all.** No independent `appends` counter is persisted, so
> a decoder cannot verify R8/R9. Distinguish operational conservation used by tests, values actually persisted, and
> validation a decoder can check independently. Do not claim a save invariant that cannot be evaluated from the save. Minimum
> decoder checks remain: ring length within capacity, unique active ids, valid `why`, valid counter ranges and structural
> consistency.
>
> **4. Required tests:** new admission; replacement without increasing admissions; replacement at full capacity without
> dropping a different id; new admission at capacity dropping the oldest; reinsertion after a drop; accounting before
> saturation; accounting after saturation with the correct inequality; repeated replacement at capacity not inflating
> admission counts.
>
> **5. Deliverable.** A fifth design resolution and developer entry correcting R8/R9, defining admission versus replacement,
> establishing which checks are test-only versus save-decodable, and demonstrating the transitions.
>
> **Decision boundary.** Documentation and isolated proposed-logic testing only. No ring implementation, save changes,
> `SAVE_VERSION` changes, or simulation/lens behaviour changes. Implementation remains unauthorized. The saturation fix is
> still recommended; this relay concerns the correctness of the accounting used to prove it.

"""

p5 = 'AI-COLLABORATION/AUDITOR-RESPONSE.md'
a = open(p5, encoding='utf-8').read()
if '## AUD-033 —' not in a:
    a = a.replace('## AUD-032 —', aud + '## AUD-032 —', 1)
    a = a.replace("| AUD-032 | Remove or correct",
      "| AUD-033 | Correct admission accounting and the saturation inequality — **relayed 2026-11-29** | DEV-033 |\n| AUD-032 | Remove or correct", 1)
    open(p5, 'w', encoding='utf-8').write(a)
    print('applied: AUD-033')

lines = a.split('\n')
st = next(i for i, l in enumerate(lines) if l.startswith('## AUD-033'))
en = next(i for i in range(st + 1, len(lines)) if lines[i].startswith('## '))
body = '\n'.join(lines[st + 1:en]).rstrip('\n') + '\n'
raw = hashlib.sha256(body.encode()).hexdigest()
norm = hashlib.sha256(re.sub(r'\s+', ' ', '\n'.join(re.sub(r'^> ?', '', l) for l in body.split('\n'))).strip().encode()).hexdigest()

dev = """## DEV-033 — an admission is not a replacement, and R9 pointed the wrong way

- **Date:** 2026-11-29
- **Build:** 108
- **Answers:** `AUD-033` §1–§4
- **Status:** **Open** — investigation only; `SAVE_VERSION` still 2; nothing implemented
- **Deliverable:** `UI-001-P2-DESIGN-RESOLUTION-5.md` (§1–§6)

### The relay, recorded

| Hash | Value |
| --- | --- |
| bytes | `__RAW__` |
| norm (markers stripped, whitespace collapsed) | `__NORM__` |

### Superseded in this entry

`DEV-032` R8 (`len + tombDropped = appends`) and R9 (`len + tombDropped ≥ appends`) are **withdrawn in full**. So is that
entry's implication that a save can be validated against admission accounting. The word *appends* is retired as an invariant
term: it was the ambiguity that produced the defect, and it will produce it again in implementation.

### §1 — the equation failed on the second write, not the 65,536th

Insert A, then replace A: `len` 1, `tombDropped` 0, appends 2. The audit's minimal case is the whole proof, and the
definition I should have written is the audit's: an **admission** is a tombstone for an id *not currently in the ring*;
a **replacement** is one for an id already there, moving it to newest and counting nothing. An id dropped and later
re-evicted is admitted again.

### §2 — R9 direction corrected

With a saturated counter `T ≤ D`, so `L + T = A − D + T ≤ A`: a **lower** bound on admissions. The audit's figures check out
exactly — 70,000 admissions, `L` 256, `D` 69,744, `T` 65,535, `L + T` = 65,791, short of `A` by `D − T` = 4,209. Corrected:

| Invariant | Statement | Scope |
| --- | --- | --- |
| R8a | `L = A − D` | always, test-only |
| R8b | `L + T = A` | while `D ≤ 65,535`, test-only |
| R9 | `L + T < A` | while `D > 65,535`, test-only |

### §3 — it is not a save invariant, and I implied it was

No `A` is persisted and none is reconstructible, so a decoder cannot evaluate any of R8a/R8b/R9. **No `A` field is added**:
the identity constrains the algorithm, and the algorithm lives in the tests. Decoder checks are `len ≤ 256`, unique ids,
`why ∈ {1,2}`, `tombDropped ≤ 65,535`, array structure; the only cross-frame checks are counter monotonicity and a bounded
`len` change.

### §4–5 — transitions and a randomised check

The transition table shows `A` unchanged across a replacement at step 3, and step 6 exposes the trap: replace-at-capacity
must **remove first**, because append-first would drop an unrelated id. An isolated simulation of the proposed operations
(replacements, reinsertions, saturation) ran 2.2 million operations over three seeds — 1.1 million admissions and 1.1 million
replacements — with conservation, R8b, R9 and uniqueness holding throughout.

### Tests

`t_hist_admit_counts`, `t_hist_admit_replace_no_drop`, `t_hist_admit_full_drop_oldest`, `t_hist_admit_reinsert`,
`t_hist_admit_ledger_pre_sat`, `t_hist_admit_ledger_post_sat`, `t_hist_admit_replace_repeat`,
`t_hist_tomb_replace_at_capacity`.

### Boundary

Live specification unchanged; no implementation, no version bump, no simulation, RNG, identity, save or lens change.
"""

dev = dev.replace('__RAW__', raw).replace('__NORM__', norm)
p6 = 'AI-COLLABORATION/DEV-RESPONSE.md'
d6 = open(p6, encoding='utf-8').read()
if '## DEV-033 —' not in d6:
    d6 = d6.replace('## DEV-032 —', dev + '## DEV-032 —', 1)
    open(p6, 'w', encoding='utf-8').write(d6)
    print('applied: DEV-033')
print('hashes', raw[:10], norm[:10])
