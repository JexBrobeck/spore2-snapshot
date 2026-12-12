# Provenance-check rule for evidence packets

Rule of record: SENTINEL-R60 (relay/queue), with the lessons of SENTINEL-R61.
Committed under DIR-D295 as amended by DIR-D384, on the Director's authorization
in CLAUDE-R203. Kept by Sentinel, evidence custodian for F0-EXIT-001.

This document is the rule, not a check of any packet. It names no evidence packet
and carries no hash of one, so it holds no claim that a later packet could contradict.

## 1. What every evidence packet must carry

1. **Its pin.** The packet names the commit it was produced at as a full
   40-character commit id, and says whether that pin is the branch tip by
   `git ls-remote` at the time of writing or an ancestor of it. A reader must be
   able to tell a packet made at the tip from one made at an older tree.
2. **The file set it claims.** The packet names every file it claims as evidence,
   one path per line, each with its sha256 computed from the bytes at the named pin
   (the committed bytes, never a working copy).
3. **A manifest names its pin.** The manifest itself carries the pin, in the form
   above. A manifest whose pin lives only in a neighbouring document is weaker
   than this rule asks: a reader holding the manifest alone cannot tell which tree
   its hashes were taken at. (SENTINEL-R61, M1-ROW-12-F1.)

## 2. The outcomes of a check

A check compares the claimed set against the pin and reports one outcome per file.

- **Match.** The file is retrievable at the pin and its sha256 equals the claim.
- **Differ.** The file is retrievable at the pin and its sha256 differs from the
  claim. A differ is raised as a finding and never quietly corrected.
- **Unverified.** The file cannot be retrieved: it is absent at the pin, named in a
  manifest but not committed, or retained only off-repository at a path that cannot
  be reached. Unverified is its own outcome and never counts as a pass.
- **Unclaimed.** The file is present at the pin and named by no line of the claimed
  set. A packet that understates what it holds misleads as surely as one that
  overstates it, so an unclaimed file is reported as its own outcome.
- **Incomplete.** A manifest that omits its own file from its own hashes is
  incomplete rather than failed, because a file cannot carry its own hash.

## 3. What a packet with these outcomes may do

- A packet with **any unverified file does not close**. It may be read, quoted and
  carried as work in progress, but it is not delivered evidence.
  (F0-EXIT-001-F7, accepted in the plan's section 4 as amended by DIR-D387.)
- A **differ** blocks the file it names until the packet is regenerated or the
  difference is dispositioned by GPT or the Director.
- An **unclaimed** file is raised as a finding and dispositioned by GPT or the
  Director; it does not by itself block a packet.
- An **incomplete** manifest is noted, not failed.

## 4. A derivation that cannot be rerun is unverified as a rerun

A script or procedure a packet offers as the derivation of its numbers is verified
only if a reviewer can rerun it from the packet alone: its inputs are committed in
the packet, it names its pin in its own text rather than only in a neighbouring
document, and it does not depend on a path outside the repository.

- A derivation that fails this is **unverified as a rerun**, even when the numbers
  it produced are independently verified against the packet's own table or a second
  artifact. The numbers may stand; the derivation does not.
- The packet must record such a derivation as a limitation in its own account, so
  the gap travels with the numbers. (SENTINEL-R61, M1-ROW-12-F2; recorded as a
  limitation in row12a RECOVERY.md and carried in DIR-D388.)

## 5. What the rule cannot reach

The rule checks bytes at a pin. It cannot verify a step that happened outside the
repository: a copy made over a device link, a reading of a folder on someone's
machine, a fetch of a deployed site. For those steps the packet carries an
attestation, and the attestation is named as an attestation, never presented as a
hash. Sentinel states this boundary in every review rather than reaching past it.

## 6. How Sentinel applies it

- Every packet review names the pin it was read at, and says whether `git ls-remote`
  and `git fetch` agreed at run time.
- Every hash reported is of committed bytes read with `git cat-file`, or of a file
  fetched at the named pin, never of a working copy.
- Findings are numbered per work item (`<item>-F<n>`), counted up and never reused.
- A prerequisite that fails stops the review, and the blocker is reported with the pin
  instead of a partial verdict.
