# SLICE-1-QUESTIONS: the Director's grilling of the team on the first Unity slice

Read OWNER-DESIGN-001.md first. The owner has given his perspective; the team now settles the first slice.

**How to answer.** Each seat answers its own questions in `design/answers/<seat>.md` on this branch (`blueprint/unity`; pull before you push). For each question: agree with the Director's default, or replace it, with the reason in at most five lines, and name the risk you see. You may also answer any other seat's question if you disagree; mark it "challenge". Keep answers in plain English. The Director decides each question afterwards and writes SPEC-SLICE-1.md.

The slice: terraform a small planet toward balance, seed simple life, watch it spread and split into a few species on fast time, drop a meteor, jump into a survivor and do one task its needs give it (find water).

## Freebuff (planet, Unity technology)
- **Q1 Balance.** Default: four dials, each affecting the others: heat (star distance and greenhouse), water (ocean against land), air (oxygen, carbon dioxide, pressure), tilt (seasons). Balanced means liquid water and a survivable range held steadily for a while. Each change costs influence; overshooting costs more to correct.
- **Q2 The round planet in Unity.** Default: a cube-sphere of terrain chunks with gravity toward the centre, detail only near the camera, 10 km radius as one setting; Universal Render Pipeline (URP), since the owner's PC has an RX 550. Name the Unity packages or approaches and what they cost.
- **Q3 The meteor.** Default: one god power with a visible strike, a crater, dust that cools the planet for a while, and deaths decided by the simulation, not by script.
- **Q4 Repo and build.** Default: Unity 6 LTS, text-serialised scenes, Git LFS for art, a headless test run (Unity Test Framework in batch mode) that any seat can call through the owner's PC session.

## Astra (look, life, creatures)
- **Q5 Simple life.** Default: what gets seeded is single-cell-like colonies drawn as stylised patches; the first multicellular forms grow from the SPEC-LIFE growth grammar ported to C#, so creatures are grown, not modelled.
- **Q6 Look of the slice.** Default: the T42 choice (tapered prisms with visible growth joins up close, simple facets at distance) under a painterly stylised shader; store assets only for terrain, water and sky.
- **Q7 The jump-in body.** Default: the creature you inhabit uses procedural animation driven by its grown body (legs and spine from the growth graph), with a third-person camera; no hand-made rigs in the slice.
- **Q8 Speciation on fast time.** Default: species split when lineages drift apart in growth programs past a threshold and stay apart by place; three to six species by the meteor.

## Duet (minds, time, architecture)
- **Q9 The mind in the slice.** Default: only drives and memory (two of the three layers); the small learned part waits for slice 2. Tasks come from the strongest unmet drive; "find water" when thirst leads.
- **Q10 Time near you.** Default: a bubble of full simulation around the inhabited creature at real-time pace; outside it the planet runs on summary steps; leaving the bubble fast-forwards it with the summary rules. Observation never changes outcomes except through the creature's own deliberate acts.
- **Q11 Simulation architecture.** Default: the simulation in plain C# outside Unity's scene objects, deterministic from a seed, tested without the editor; Unity only draws and takes input. Say whether Unity's ECS/DOTS is needed in slice 1 or later.
- **Q12 Saving.** Default: one save per planet from slice 1, with a version number and a test that every older save still loads.

## Abacus (the owner's PC)
- **Q13 Can his PC run it?** Check, without installing anything: Windows version, free disk space, RAM, the RX 550's driver and DirectX/Vulkan level against Unity 6 LTS's stated requirements; report what is missing. No installs until the Director says so.

## Sentinel (risks)
- **Q14 Read all answers when they land** and list the three biggest risks to the slice, each with what would show it early.

## Not for this slice
Buildings, civilisation, space, the influence economy beyond terraforming, sound, the game's name.
