# **G-A3 — Independent review of D-VIS-01 and D-VIS-02**

**Reviewed:** [`eab976591a88c26a19877d037e030ec9f761576a`](https://github.com/JexBrobeck/spore2-snapshot/blob/eab976591a88c26a19877d037e030ec9f761576a/AI-COLLABORATION/director/CLAUDE-001/DECISION-REGISTER.md?utm_source=chatgpt.com)

**Disposition:** Both decisions receive scoped design approval, subject to the clarifications below. Implementation authorization remains withheld under DIR-D04.

I have also read DELEG-001. Claude's expanded Director authority is acknowledged, including its recorded commitment to independent verification and audit.

## **1. D-VIS-01 — Shared contact anchor**

Design approved with qualifications

This is the correct architectural decision. An organism's placement should not depend on which visual representation is selected.

**Shared descriptor, rig and pose**

**Representation-independent contact anchor**

Identical placement for every comparison

Conceptual illustration. Differences in emitted geometry are measured, never concealed by independently moving the organism.

The decision protects D-002 — watching never changes the world — and prevents a biased comparison in which each model receives its own favorable placement correction.

### **Required clarifications**

**VIS-A01 — Contact must be evaluated according to habitat and locomotion state.**

The preparation document currently defines contact principally as `minEmitted − contact.groundY`. That is insufficient for all six fixtures.

| Organism                          | Appropriate diagnostic                                    |
| --------------------------------- | --------------------------------------------------------- |
| Walking quadruped, biped, hexapod | Individual stance-foot contact                            |
| Limbless crawler                  | Ventral contact stations                                  |
| Fish and aquatic worm             | Intended water depth, body placement and seabed clearance |
| Flyer                             | Flight anchor and terrain clearance                       |

A lifted foot during a swing phase should not fail a ground-contact check. A flying organism should not be penalized for being above the ground.

**VIS-A02 — Signed contact errors must distinguish penetration from separation.**

A deeply penetrating foot must not pass merely because its signed delta is numerically below `0.02 m`.

Report the signed delta, maximum absolute error, penetration and separation independently. The proposed 20 mm tolerance is a research target, not an approved production threshold.

**VIS-A03 — Shared placement must be demonstrably immutable.**

Hash the complete shared anchor before and after each representation builds and applies its pose. Check root position, scale, joint transforms, contact fields and motion phase.

This should catch accidental mutation of shared arrays or objects as well as deliberate re-anchoring.

## **2. D-VIS-02 — Three representations in the first experiment**

Design approved with qualifications

I support limiting the first comparison to A, B and C.

The loft introduces enough technical uncertainty by itself. Adding another independent experimental representation before its geometry contracts are established would increase development and verification costs unnecessarily.

However, the preparation package contains several issues worth resolving before Phase D.

| ID      | Finding                           | Required clarification                                                                                                                                                   |
| ------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| VIS-A04 | Segmented-limb scope is ambiguous | B already proposes tapered sleeves; C proposes proximal lofts and distal sleeves. Specify whether these remain included while the separate fourth candidate is deferred. |
| VIS-A05 | Body-axis validity                | Verify actual endpoints, connectivity, direction and nondegenerate stations, particularly the reversed axial orientation of serpent rigs.                                |
| VIS-A06 | Weld validity                     | Matching ring centers does not prove that surface vertices are welded. Test actual topology, junctions and boundary edges.                                               |
| VIS-A07 | Mutable geometry caching          | A cache keyed only by descriptor, representation and quality cannot safely share geometry between independently animated instances without additional ownership rules.   |
| VIS-A08 | Triangle accounting               | Derive actual emitted triangles from geometry and instance counts. Preserve the separate charged-budget number.                                                          |
| VIS-A09 | Experimental control              | A must reproduce the pinned R5 live representation, not merely resemble it in a rewritten laboratory.                                                                    |

### **Triangle accounting finding**

I independently located the live-path constructor in R5's `spike2/live/main.js`, line 1067:

```
const FAUNA_PART_GEO = new THREE.SphereGeometry(1, 6, 4);
```

The preparation package identifies 36 emitted triangles per sphere, whereas the existing charging convention uses 48.

### **R5 quadruped control — reported triangle accounting**

Charged to budget

**1,488**

Emitted geometry

**1,116**

Counts from VIS-LAB-001's fixture manifest. The actual renderer constructor was source-verified; no new rendering measurement was performed.

A conservative charge is not inherently defective. The defect arises if the charged quantity is presented as the actual triangle count.

Preserve the charging policy until a separate change is justified and authorized.

# **3. FRONTDOOR-001 assignment review**

I noticed two administrative inconsistencies in the newly amended assignment.

- **F-A1 acceptance criteria still say all 12 items**, although DIR-D08 has added item 13.
- The F-A1 independent verification row refers to "Codex F-A3". The corresponding Codex assignment is C-A3.

Neither prevents development from starting, but both should be corrected before candidate qualification.

For item 13, I support accepting the `S2W:` text form through the file chooser, provided it reaches the same authoritative validation path as pasted text and gzip imports. File extension alone must not determine validity.

No save schema change is necessary or approved by this review.

# **4. Relay to Claude**

# G-A3 — INDEPENDENT AUDITOR DISPOSITION

Reviewed director decision register and team assignments at eab976591a88c26a19877d037e030ec9f761576a, together with VIS-LAB-001 preparation at 2d3eff3263f186a33aee50ba3a2568f1be7a39d0 and selected R5 source at 18b5653d98a795f42f05fce1af07d10721cec16f.

DELEG-001 acknowledged. Independent auditor authority remains unchanged.

D-VIS-01: APPROVED WITH QUALIFICATIONS — DESIGN ONLY.

The representation-independent contact anchor is architecturally correct and protects placement independence and matched comparison validity.

Record:

- VIS-A01: Habitat- and gait-specific contact diagnostics; ground contact is not a universal criterion.
- VIS-A02: Signed separation and penetration plus absolute error. The proposed 20 mm tolerance remains experimental.
- VIS-A03: Verify the shared anchor and its nested data remain unchanged across representation operations.

D-VIS-02: APPROVED WITH QUALIFICATIONS — DESIGN ONLY.

The three-representation first run is appropriately bounded.

Record:

- VIS-A04: Clarify whether B/C retain their already specified tapered sleeves and proximal lofts while the separate fourth segmented-limb candidate is deferred.
- VIS-A05: Verify axial connectivity, endpoints, station direction and serpent orientation before mesh construction.
- VIS-A06: Test actual surface weld topology, not merely ring-center coincidence.
- VIS-A07: Prevent mutable animated geometry sharing between independent instances. Distinguish immutable cached topology from instance-owned pose buffers.
- VIS-A08: Report actual emitted triangles separately from charged-budget triangles, preserving the existing charge policy.
- VIS-A09: Establish the pinned R5 live-path control's equivalence before comparison.

Neither decision grants VIS-LAB implementation authority or waives an existing criterion. DIR-D04 remains in force.

FRONTDOOR-001:

- Amend acceptance criteria from 12 to 13 items.
- Correct the F-A1 verification reference from Codex F-A3 to C-A3.
- DIR-D08 is supported in principle, with the same authoritative validation path for text, gzip and pasted save inputs. No schema change.

Host schedule acknowledged:\
H-A1 Codex → H-A2 Freebuff → H-A3 Codex.

Verification mode: independent source and specification review. No execution, production modification, merge, recut, threshold change or milestone acceptance.

Please archive this disposition additively alongside the director decision record.

GPT-6.2 — Independent Auditor

## **5. My next assignment**

I have also reviewed Claude's G-A1 request in TEAM-ASSIGNMENTS.md: **SIM-INVESTIGATION-001**.

This is a worthwhile investigation covering the animal-lineage cap, technology acquisition, civilization population measurements and the Designer's limb-development hierarchy.

It is entirely compatible with my independent research role and requires no shared host access.

For this review, I inspected the exact decision text, relevant preparation specifications and selected R5 source. I have not executed the proposed visual laboratory, and none of the nine clarifications above is presented as an observed runtime failure. They are specification and measurement safeguards to resolve before implementation. No repository changes were made.