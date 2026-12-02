# Onboarding — collaboration handbook

This branch carries only documentation: the worked build process and the repository agent instructions, for the Director to
consider onboarding integration independently of the experimental renderer.

## What an incoming collaborator needs

- **Collaboration protocol, protected decisions, gate policy** — `AI-COLLABORATION/README.md` on the experimental branch,
  which also indexes `GATE-POLICY.md`, `PLAYTEST-CHARTER.md` and `PLAYTEST-SCENARIOS.md`.
- **Playtest charter and scenarios** — those same files; scenarios are the only accepted basis for a visual claim.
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

The Director sets acceptance gates and supplies specifications; the auditor reviews against those gates and withholds
acceptance; Codebuff implements and publishes measured evidence on a working branch without merging to main. No participant
self-accepts, and no document in the design bible overrides a technical acceptance gate.
