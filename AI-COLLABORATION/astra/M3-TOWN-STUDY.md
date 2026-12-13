# Town study · Reading the roofs

M3 First People · SPEC-M3-FIRST-PEOPLE-001 r4 §5.3 · design checkpoint R396

Start at [Ilquer](r396/mature0.svg). Eleven lit doorways mean eleven occupied house records. Look below the river for the single store bay. The hillside is a schematic layout. A roof represents a house record, never a household count or an estimate of residents. Omit seat size entirely because the same value can recur across a lineage.

![Ilquer in the mature fixture](r396/mature0.svg)

## Read a saved place

The four screens use the active planet at load in tests/fixtures/*.s2w.txt at 72ef1760. Match by fixture and tile. These are independent snapshots, with no inferred passage of time between them.

| Screen | Recorded houses | Public works |
|---|---|---|
| [Mature · Ilquer 6070](r396/mature0.svg) | 11 occupied | Stores 1 |
| [Settled · Ilquer 6070](r396/settled0.svg) | 3 occupied, 3 empty with decay 0.0463 | Stores 1 |
| [Settled · Nornora 4626](r396/settled2.svg) | 0, leave the slope clear | None |
| [Realms · Juntorford 5412](r396/realms3.svg) | 10 occupied, 2 footings | Walls 2, stores 2, worship 1, roads 1, health 1, court 1 |

![Vacant homes have boarded doors](r396/settled0.svg)
![The empty hillside](r396/settled2.svg)
![Footings and eight public work bays](r396/realms3.svg)

## Drawing contract

Read st.homes once per refresh. Use one silhouette per entry in array order, four across. Continue vertically if more rows are needed. Regroup after load without promising a persistent identity for any slot. The soft terrain, water and distant ridges have no doors, outlines or selection targets. Roof geometry is schematic and makes no material or technology claim.

Follow buildings.js. State 0 gets an intact roof and a lit door. State 1 through d = 0.3 gets a boarded door. Above 0.3 show a dip and a wall crack, above 0.6 deepen the break. Count this group once under Decayed. State 2 has broken walls without a roof. State 3 has only the foundation. An unknown state needs a labelled unknown marker. Treat missing records as unavailable rather than asserting zero.

![Illustration key, independent of the saves](r396/key0.svg)

For every positive integer in st.works, draw one labelled civic structure with one linked arch bay per level. A level-two wall gets two bays on one row. These are level symbols, never a count of historic buildings. No level means no arch. Use additional rows for overflow. Read the object directly to avoid initialising missing keys.

## Review on return

Compare current records with the visible totals and accessible text. Announce the place and grouped counts before the works. A tap on a group should explain its source. A change in the total alone cannot identify which building disappeared or who moved. Link a cause only when recorded.

Checkpoint verification covers four house counts, four summed work levels and five screen bounds in Chromium. The illustrated key supplies the missing decayed and ruined examples. No product files changed.
