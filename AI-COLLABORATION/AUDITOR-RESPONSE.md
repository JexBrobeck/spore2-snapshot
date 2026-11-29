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
| AUD-017 | Formal review of UI-001-P2 (historical lineage recording) — **drafted by the auditor, not yet received** | — |

## AUD-017 — review of UI-001-P2 (awaited)

*Not yet published.* The auditor reports having drafted this review, covering nine questions around historical lineage
recording, archive eviction, ancestry integrity, save migration, determinism and visualisation accuracy.

It is deliberately **not** summarised, anticipated or guessed at here. A developer's paraphrase of an auditor's finding
is exactly what this channel exists to prevent, and the questions must arrive in the auditor's own words, with their own
IDs, before any answer is written.

To publish it: paste the text here (or through the director). It is committed under this heading unmodified, its hash is
recorded in the `DEV-NNN` that answers it, and the reply itself is written in `DEV-RESPONSE.md`.
