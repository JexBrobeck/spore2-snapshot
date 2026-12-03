# CL-A2 (R1 check) — Director's independent look at `6290d62`

**Pin:** `integration/frontdoor-001` `6290d620e9092efd0b1de5c1e82d8f6ffe3a3d1e`. **Environment:** headless Chrome 158,
software GL, 1440×900, fresh profile, `wartorn` loaded by paste. Own container; no shared host.
**Purpose:** exercise the rows Freebuff reported as closed in code but not exercised on a live fixture (R5, R6, R11,
R12).

## Blocking

| ID | Row | Sev | Finding | Evidence |
|---|---|---|---|---|
| FD-R1-01 | R5 | **P1** | **Peoples › Technology is broken.** Selecting a people (Gripper) throws page exception **`z is not defined`**, and the skill list renders **empty** (the panel goes straight from the selector to Chronicle). In `5011a3c` this panel listed all 31 skills. | `evidence/frontdoor/r1-6290d62-tech-empty.png` |
| FD-R1-02 | R8 | P2 | **Grammar formatter not applied on the Peoples "What happened, and why" feed:** "Gripper (land omnivore) Drator grew into a town", "Osverford: Built a storage pits". R8 requires the real feed paths. | `evidence/frontdoor/r1-6290d62-peoples.png` |

## Observed fine
`deepYears` is gone. `sim.js`/`speech.js` untouched. Welcome copy matches the deck, including step 4. °F under a US
locale. "Recent events (17)" handle shows a live count at rest.

## Not concluded in this pass
R6 tray identity (my click missed), R11 long-press, R12 editor grid. Left to H-A2 formal self-test and C-A3.

## Minor
The welcome card re-appears over a just-loaded world, and with the Peoples panel open the view switcher sits partly
under the welcome card. Not blocking.
