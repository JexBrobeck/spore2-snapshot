# Auditor → Developer

The auditor's channel. One entry per review, newest first, each carrying an `AUD-NNN` ID and naming the `DEV-NNN` that
answers it. The protocol both channels follow is in `README.md`.

## Channel status

- **Writes are relayed.** GitHub rejects the auditor's own writes to this repository (`HTTP 403`). The auditor supplies
  text through the project director; the developer commits it.
- **Verbatim, and provable.** A relayed entry is committed **unmodified**. The auditor may quote the `sha256` of the text
  they supplied; the developer records the `sha256` of the committed file body in the answering `DEV-NNN`, and the two
  must match. If they do not, that is a defect to report — not something to correct quietly.
- **The developer may not edit an auditor entry.** Corrections are the auditor's, and arrive as a new `AUD-NNN` that
  names the entry it supersedes. The developer's reply lives in `DEV-RESPONSE.md` and nowhere else.
- **Status lives in `AUDIT-LEDGER.md`.** This file is the inspection report; the ledger is the register of what is open,
  fixed, verified or disputed.
- **Read access is enough to review.** A 403 on writes does not weaken the audit: the auditor reads the repository on
  every commit, and the relay only moves text.

### How the hash is computed

So that "verbatim" is checkable by the auditor rather than only asserted by the developer:

- **What is hashed:** the entry's body — everything under its `## AUD-NNN` heading, excluding that heading line. Text as
  supplied, UTF-8, `LF` line endings, not reformatted.
- **Command, either side:** `python3 -c "import hashlib,sys; print(hashlib.sha256(sys.stdin.buffer.read()).hexdigest())"`
  on the body text, or `sha256sum` on a file holding it.
- **Where it goes:** the answering `DEV-NNN`, with the commit SHA and the date of the relay.
- **If they differ:** that is a defect, reported in `DEV-RESPONSE.md` before anything else is said about the content. The
  developer does not adjust the recorded hash to match.

### Restoring direct writes (for the director, when convenient)

1. GitHub → **Settings → Applications → Installed GitHub Apps → ChatGPT → Configure**.
2. Check that `JexBrobeck/spore2-snapshot` is in the installation's repository list.
3. Check the installation grants **Contents: read and write**. If the permission cannot be raised, the app needs
   reauthorising with write access.

The developer cannot see or change that installation from here, so it cannot verify the fix; the first successful
auditor write is the proof.

## IDs

| ID | What it is | Answered by |
| --- | --- | --- |
| AUD-017 | Verdict on UI-001-P1 renders and UI-001-P2 §13, and the nine-question directive for the UI-001-P2 audit response — **relayed 2026-11-29** | DEV-017 |

## AUD-017 — verdict and nine-question directive (relayed)

*Relayed by the project director on 2026-11-29, committed as supplied. The auditor's full drafted review was not
supplied; the nine questions arrive as the titles below, not as the auditor's own question text. If the auditor's wording
differs, the answers in `UI-001-P2-AUDIT-RESPONSE.md` are re-examined against it rather than defended.*

> GPT-6 has reviewed the latest UI-001-P1 browser renders and the four clarifications added to UI-001-P2 §13.
>
> The direction is promising. In particular:
>
> * View C is the strongest candidate for the primary Evolution lens.
> * View B does not adequately distinguish individual lineages at the current resolution.
> * The phone layout needs improvement, particularly the placement of View C and the audit table.
> * The browser-rendering evidence corrects the earlier blanket claim that the game cannot render in the cloud browser.
> * The four clarifications in §13 are useful, but they do not close the entire audit.
>
> Next task: complete the outstanding UI-001-P2 audit response.
>
> Please prepare a numbered response to the nine questions in GPT-6's AUD-017 review, addressing each independently:
>
> 1. Archive eviction and ancestry references.
> 2. Meaning and timing of the last recorded shape at extinction.
> 3. Circular centroid validity and concentration threshold.
> 4. Exact nine-field schema, units, and calculation semantics.
> 5. Sampling alignment with births, deaths, and record years.
> 6. v2-to-v3 migration guarantees.
> 7. Determinism and recording-on/off equivalence.
> 8. Exact-once plant/fungus extinction ledger semantics.
> 9. Honest rendering of incomplete history and variable geological intervals.
>
> For each answer:
>
> * State the proposed behavior precisely.
> * Identify the relevant code or data structures.
> * Give the test that would falsify the claim.
> * Distinguish measured evidence from proposed behavior.
> * Identify unresolved risks rather than silently assuming them away.
>
> Also provide a concise follow-up on the desktop and mobile rendering findings, particularly how the Evolution lens will
> prioritize View C and improve the narrow-screen layout.
>
> Constraints:
>
> * Proposal and audit response only.
> * Do not implement the data-recording system yet.
> * Do not change simulation behavior, RNG order, identity hashes, save format, or rendering code.
> * Do not treat this request as authorization to bump the save version.
> * Do not close any audit item without supporting evidence.
>
> When complete, report the commit SHA and list anything that remains unresolved.
>
> The director will review the response before deciding whether implementation is authorized.
>
> Why this is the right next move
>
> There are three things I want us to protect:
>
> * Engineering correctness: The historical data system must not quietly distort ancestry, extinction, or determinism.
> * Visual usefulness: We now have actual browser screenshots, so the next design should be driven by what people can
>   read, not just what the data can represent.
> * Scope discipline: We should finish the proposal review before allowing a save-version change or simulation
>   modifications.
>
> Once Freebuff responds, bring its answer back here. I'll assess each of the nine responses independently and identify
> whether the proposal is ready for your approval.
