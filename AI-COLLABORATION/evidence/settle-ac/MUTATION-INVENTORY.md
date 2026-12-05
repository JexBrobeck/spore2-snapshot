# SETTLE mutation inventory at 051d63b

The audited files (sim.js, boats.js, society.js, mark.js, calamity.js) are byte-identical in Git between the original pin 602af10 and the updated pin 051d63b.

## Draft 2 sites

| Site | Authoritative path |
|---|---|
| sim.js:3452 | OFF_TOWNS legacy baseline |
| sim.js:3475 | Legacy town growth |
| sim.js:3430–3440 | Town abandonment and removal |
| sim.js:3504–3560 | Land town founding |
| sim.js:2581–2614 | New lineage on town split |
| sim.js:978,4902 | Constructor and primordial resets |
| calamity.js:79 | Calamity deaths |
| calamity.js:93–96 | Calamity flight |
| mark.js:88–91 | Flood flight |
| society.js:726–739 | Refugee relocation |
| society.js:778–786,1467–1473 | Conquest sack and raiding sack |
| society.js:796–814 | Held conquest |

## Frozen removal paths

| Site | Required handling |
|---|---|
| sim.js:3892–3895 | Ecological extinction, retire as extinct |
| sim.js:4021–4025 | Evolutionary eviction, retire as displaced before admission |
| sim.js:4057–4061 | Player replacement, retire as displaced before admission |
| sim.js:1266,3767 | Bulk clear, preflight as one transaction |
| sim.js:978,4902 | Whole-world reset, clear whole state |

## Additional paths observed on the pin

- boats.js:291–323 creates and inserts a maritime settlement at landing. Its source call is society.js:847. Resolve whether the frozen founding rule applies to that path and authorize the boats.js seam if it does. A settlement can enter the authoritative array independently of the land-founding function.
- sim.js:2717–2740 changes a held town's lineage during later absorption, distinct from the initial conquest. Reconcile the change in ownership while preserving resident ancestry.
- sim.js:3735–3746 replaces the animal roster when seeding and filters predator lineages. Cover these roster removals with the appropriate retirement preflight when applied to existing state.
- Draft 2 calls for a preregistered death fraction for sack losses. Frozen §1 supplies no such fraction. The ecological thinning factor is specified for its existing operation. Resolve the demographic sack quantity before implementing that path.

## DIR-D161 field collision

- sim.js:3079–3095 on 051d63b rebuilds st.res as the town's resource inventory every annual territory/resource pass. buildings.js, places.js and speech.js also read that field. The Stage A synthetic town fixtures did not reach this writer.
- The in-progress mature-world experiment reached job 1, subyear 2 of 4. With the pace changed to 2, serialization preserved the active cursor and span. Both runs completed job 1 with equal snapshot fingerprints, and resetting the cursor diverged. Before job 2 demographic flow, the existing annual resource writer replaced resident integers with inventory objects. The invariant rejected the input. Job 2 and Stage A are unqualified.
- This needs a representation ruling before further integration. A distinct demographic town field such as st.dem.res would preserve existing resource readers and disabled-world identities. Keeping the frozen top-level resident field would instead require a migration of the existing resource representation and changes outside the current authorized file list.

## DIR-D164 namespace decision

Town demographic stocks now live in st.dem.res and st.dem.guest. Existing st.res resources remain on their previous path. The mature fixture resumes after subyear 2 of 4 with its captured span intact despite changing pace to 2. The subsequent annual job traverses the resource writer, completes two subyears, and matches the uninterrupted fingerprint. Resetting the saved cursor diverges. The scheduler fixture seeds the demographic stocks explicitly to exercise conservation across the old resource writer.
