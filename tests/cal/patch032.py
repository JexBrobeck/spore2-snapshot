import hashlib, re

aud = """## AUD-032 — remove or correct the tombstone sequence invariant (relayed)

*Relayed by the project director on 2026-11-29, answering `2ecc127`. Investigation and recommendation only.*

> `seq` is still a `Uint16Array` that increments on every write. A ring containing `… 65534, 65535, 0, 1, 2` is physically
> correct and ordered by recency but numerically not increasing, so "strictly increasing down the ring" and "a save violating
> it is corrupt" cannot both hold across wrap. "Within the ring generation" does not resolve it unless a generation boundary
> is defined, persisted and validated, and no such boundary exists.
>
> **A. Remove `seq`.** The dense array already encodes recency. Determine whether `seq` contributes any information beyond
> position and `why`. If the ring can be specified by ids, reasons, length, positional order and `tombDropped` alone,
> recommend removing it from the schema.
>
> **B. Retain as a diagnostic counter.** Never used for retention, no numeric monotonicity across wrap, permitted
> duplicate/wrapped values defined, only meaningful properties validated, and a stated diagnostic purpose.
>
> **C. Widen to `u32`.** Cost it, and establish whether it solves the problem or postpones it — a 32-bit counter still wraps
> eventually.
>
> **Prove the ring invariants independently of sequence values:** unique active ids; positional recency; oldest-first
> overwrite; replacement moving to newest; `why` upgrading from 2 to 1 and never downgrading; replacement of an id whose
> prior tombstone was dropped; `tombDropped`; append accounting. Do not include a sequence-order invariant unless the chosen
> representation makes it valid under all permitted operations. Provide a state-transition example across sequence wrap if
> `seq` remains.
>
> **Recheck the storage claim.** The raw delta of 2,800 B is right for 1,400 rows × 2 bytes, but the compressed delta was not
> measured, and compression of a whole save is not bounded by the raw delta because changing the payload changes compression
> interactions. Either measure it with the real save encoder or label 0.19% as a raw-size comparison rather than a guaranteed
> bound.
>
> **Deliverable.** A dated follow-up and developer entry reporting the selected `seq` policy and rationale, corrected ring
> invariants, a wrap test if applicable, whether removing `seq` changes the packed storage, correctly labelled raw versus
> compressed estimates, and remaining uncertainties.
>
> **Decision boundary.** Documentation, investigation and isolated proposed-logic testing only. Do not implement the ring,
> remove or widen `seq`, change `cells`, `SAVE_VERSION`, or any save, simulation, RNG, identity or lens behaviour. The live
> specification remains unchanged.

"""

p5 = 'AI-COLLABORATION/AUDITOR-RESPONSE.md'
a = open(p5, encoding='utf-8').read()
if '## AUD-032 —' not in a:
    a = a.replace('## AUD-031 —', aud + '## AUD-031 —', 1)
    a = a.replace("| AUD-031 | Tombstone recency",
      "| AUD-032 | Remove or correct the tombstone `seq` invariant — **relayed 2026-11-29** | DEV-032 |\n| AUD-031 | Tombstone recency", 1)
    open(p5, 'w', encoding='utf-8').write(a)
    print('applied: AUD-032')

lines = a.split('\n')
st = next(i for i, l in enumerate(lines) if l.startswith('## AUD-032'))
en = next(i for i in range(st + 1, len(lines)) if lines[i].startswith('## '))
body = '\n'.join(lines[st + 1:en]).rstrip('\n') + '\n'
raw = hashlib.sha256(body.encode()).hexdigest()
norm = hashlib.sha256(re.sub(r'\s+', ' ', '\n'.join(re.sub(r'^> ?', '', l) for l in body.split('\n'))).strip().encode()).hexdigest()

dev = """## DEV-032 — the counter had no reader, so it goes; and two counters can lie after wrapping

- **Date:** 2026-11-29
- **Build:** 108
- **Answers:** `AUD-032` §1–§4
- **Status:** **Open** — investigation only; `SAVE_VERSION` still 2; nothing implemented
- **Deliverable:** `UI-001-P2-DESIGN-RESOLUTION-4.md` (§1–§5)

### The relay, recorded

| Hash | Value |
| --- | --- |
| bytes | `__RAW__` |
| norm (markers stripped, whitespace collapsed) | `__NORM__` |

### §1 — `seq` is removed, on the consumer argument, not on convenience

The strict-increase claim is withdrawn: `Uint16` wrap makes it false, and the generation boundary that would rescue it is
neither persisted nor defined. Recommendation **A** — delete `seq`. Search shows no consumer: it appears only in the schema
sketches and in a diagnostic harness that fabricates it. Every question the ring answers is positional or boolean.

**B** is rejected because a diagnostic counter with no reader, whose permitted wrap values must be specified, is dead
weight; a non-persisted build counter gives the same debugging value free. **C** is rejected because 4.29 × 10⁹ writes only
postpones a wrap that nothing observes.

### §2 — invariants R1–R9 without any counter

Nine invariants, of which R3 (positional recency) is explicitly **a property of the operations, not of the stored values**:
a save cannot check it, and does not need to. Only R1, R2, R6 and R8/R9 are decodable checks. The six-step transition table
shows replacement, fullness, the first overwrite and reinsertion without a counter.

### §3 — storage measured

`seq032.js` on `realms`: widening `cells` to `u32` costs **+500 B compressed, 0.0299%** of the 1,670,219 B baseline — not
the 0.19% I implied, which was a raw-size comparison. Removing `seq` saves **469 B compressed**. Net **+31 B**. The earlier
2,800 B was right for a hypothetical 1,400-row world; this fixture gives 960 rows, hence 1,920 raw bytes.

### §4 — a new defect: `tombDropped` and `namesDropped` wrap to zero

At 65,536 drops a `u16` returns to 0, and classification would move from "no surviving evidence" to "never recorded" — false
certainty about a lineage that did exist. Both should **saturate at 0xFFFF**; the latch is lossless because every consumer
asks only whether anything was dropped. Append accounting becomes `≥` after saturation.

### Tests

Added `t_hist_tomb_move_no_counter`, `t_hist_tomb_state_machine`, `t_hist_ring_schema`, `t_hist_dropped_saturates`,
`t_hist_appends_accounting`. Withdrawn `t_hist_tomb_order_invariant` and `t_hist_tomb_replace_after_wrap` — the first tested
a false claim, the second a condition that no longer exists.

### Boundary

Live specification unchanged, including the `seq` still drawn in its schema sketch. No implementation, no version bump, no
simulation, RNG, identity, save or lens change.
"""

dev = dev.replace('__RAW__', raw).replace('__NORM__', norm)
p6 = 'AI-COLLABORATION/DEV-RESPONSE.md'
d6 = open(p6, encoding='utf-8').read()
if '## DEV-032 —' not in d6:
    d6 = d6.replace('## DEV-031 —', dev + '## DEV-031 —', 1)
    open(p6, 'w', encoding='utf-8').write(d6)
    print('applied: DEV-032')
print('hashes', raw[:10], norm[:10])
