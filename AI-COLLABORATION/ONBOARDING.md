# Onboarding — collaboration handbook

This branch carries only documentation: the worked build process and the repository agent instructions, for the Director to
consider onboarding integration independently of the experimental renderer.

## What an incoming collaborator needs

- **Collaboration protocol, protected decisions, gate policy** — `AI-COLLABORATION/README.md`, which indexes
  `GATE-POLICY.md`, `PLAYTEST-CHARTER.md` and `PLAYTEST-SCENARIOS.md`. These documents exist on canonical `main`; the
  experimental branch carries the same collaboration record, not a private copy.
- **Playtest charter and scenarios** — those same files. The charter authorises structured, exploratory **and stress**
  play, so exploratory observation is valid evidence; the scenarios are the reproducible core, not the only permitted
  form of play. Evidence must be preserved and attributed either way.
- **Evidence preservation** — captures, transcripts and measurement JSON live under `AI-COLLABORATION/renders/<milestone>/`
  and are committed with the work they describe. A claim without a committed artefact is not evidence.
- **Build process** — `BUILD-PROCESS-001.md` in this directory.
- **Agent instructions** — `AGENTS.md` at the repository root.
- **Design bible** — `AI-COLLABORATION/reference/DESIGN-BIBLE-INDEX.md` on the experimental branch; all documents there are
  proposals and none authorises implementation.
- **Current assignment and branch identity** — stated in the Director's directive for each revision and in
  `R2-5-MANIFEST.md` / the evidence index on the working branch. This branch deliberately carries no assignment, because an
  assignment is per-revision.

## Roles

- **Director** — final authority: sets acceptance gates, supplies specifications, decides merges.
- **Freebuff** — developer: implements corrections, runs the browser and Node measurements, publishes evidence on a
  working branch, never merges and never self-accepts.
- **Codex** — technical engineer: native-environment execution and, where independent, execution verification.
- **GPT** — auditor and advisor: reviews source, evidence and repository identity against the gates and withholds
  acceptance.
- **Claude** — independent playtester: explores the built landscape and reports observations without changing gates.

No participant self-accepts. No document in the design bible, including MASTER-001, overrides a technical acceptance gate
or authorises implementation.
