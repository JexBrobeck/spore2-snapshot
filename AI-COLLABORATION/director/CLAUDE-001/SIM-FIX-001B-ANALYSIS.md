# SIM-FIX-001B: source analysis before writing the spec (Director, 2026-12-04)

## What the code actually does (`main` `61b09cd`)
- **Founding** (`sim.js` about 3503–3560): a people founds a town where staying pays; it founds another only when one of its towns is **≥ 85 % of its food target** (`full`), at a free spot near a full town. Up to 150 towns on the planet. The new town starts at `size: 0`.
- **Size** (`sim.js` 3448–3467): every year each town moves a quarter of the way toward `target = 8 · food(ground within its radius) · skills · cFood · social · cover · vigor`, so `size ← size + (target − size)·(1 − 0.75^years)`. **The target depends on land and skills, not on how many people the town or the lineage has.**

## Consequence
Town headcount is **not a stock**: it's a carrying-capacity proxy that relaxes to what its ground feeds. So:
- Transferring N people from the donor to the daughter at founding (SIM-FIX-001B as drafted) is **erased within a few years**: the donor relaxes back up to its unchanged target, and the daughter relaxes to its own target whether it starts at 0 or at N. The conservation invariant (DM-H01) would hold at the instant of founding and mean almost nothing a decade later.
- **The runaway growth seen in playtests (towns 3.7×, headcount 9.2× in about 28 years) comes from the founding rule, not from the missing debit**: every full town licenses a daughter, each daughter grows to its own land target, and total headcount is roughly the sum of the targets of all towns. Nothing ties total town population to the people's actual numbers (their cover on the map).
- This matches C-A5's observation that "the founding and no-site controls produced identical donor population changes".

## Recommendation (adopted as DIR-D123)
- **SIM-FIX-001B as a one-off debit is withdrawn**: it would satisfy an invariant without changing behaviour.
- The real question is a **design choice about what town population is**, and it belongs with CALIBRATION-001 CAL-04, not a bug fix:
  - **Option P (people as a stock):** a lineage's settled population is bounded by its real numbers (for example, by its cover-weighted population on the map). Founding moves people; total settled population can't exceed what the lineage has.
  - **Option K (carrying capacity, today):** keep the relaxation, but make founding depend on a real surplus (for example, the donor stays above its target for several years) and add a founding cost (the donor's vigor dips), so expansion is paced.
- GPT-6.2 to review both options against the model and CAL-04 (host-free); the Director then picks one and writes SPEC-SETTLE-001 as a protected rule change under REF-POLICY-001, measured by CAL-04 (DM-G01/G02).
- Lane B becomes: GATE-RUNTIME → SIM-FIX-001A → WATCH-PURITY-001 → (SETTLE-001 once specified) → CAL-PILOT-001.
