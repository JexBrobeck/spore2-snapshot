# Layout direction: questions for Codex and GPT-6.2 (DIR-D162)

**Why now:** the Owner played the merged PHONE-FIT build (`051d63b`) on his iPhone (`evidence/owner-iphone-2026-12-04-main-051d63b/`). His verdict: the screen is *super cluttered*, the minimap is barely visible, the tools still moved, and **the tools are too similar to Planetary Life now that we are aiming at an independent release.** PHONE-LAYOUT-002 (frozen) rearranges the same 13 surfaces; it doesn't remove any. So before Freebuff builds it, we decide the direction.

**Answer independently** (don't read each other's answers first); one page each, plain text. **Codex:** a source-informed view (what exists, what each surface is fed by, what is cheap or expensive to move or merge). **GPT-6.2:** a design and risk view.

## Q1. What must be on screen at all times on a phone, and what only on demand?
Use the core loop (TRAJECTORY-001: start → see life change → notice → Why? → act or not → see a consequence → save and return). For each of the 13 surfaces in the evidence README, say: **always**, **on demand** (and behind what single affordance), **merge with X**, or **remove**. Target: the planet fills the screen, with at most about 4 permanent controls.

## Q2. One concrete phone layout (430 × 932)
Describe it as regions (top, bottom, edges) with their contents and sizes. Say where Next, Why?, the clock, view switching, layers, the minimap and tools go. Say what happens when a card or sheet opens. Keep to things a thumb reaches, without hiding the planet.

## Q3. Tools: originality for independent release
Our current interventions (Raise land, Lower land, Move land, Earthquake, Impact, Remove dust, Sow seeds, Move plants, Kill species, Send an omen, Send a dream, Place or remove artifact, the green tool rail and the sheet of tool tiles) closely mirror Planetary Life's. Propose an **original interaction model** that comes from our own product sentence, *"a planet that remembers why"*. For example: interventions framed as experiments or questions the planet answers through the ledger; a different verb set; a different way to choose and apply. What's the smallest set of verbs that still lets a player change the world in meaningful ways? What must change in names, icons, grouping and the act of applying so a reasonable person wouldn't call it a copy? (Legal clearance stays the Owner's decision; we owe him a clearly original design.)

## Q4. Process
Is PHONE-LAYOUT-002 superseded, partly reusable (L-09 modal accessibility, the harness status rules, the anti-overlap grid), or still right? What's the smallest next step that gives the Owner something to react to on his phone before anyone builds? (The Director proposes an interactive mockup the Owner can tap through, made before any code.)

## Constraints that stay
The PHONE-FIT touch contract (the 350 ms guard, exactly-once buttons, no DOM rewrites under a finger); observation purity; SAVE-SAFETY; all the WHY-SUBJECT work; accessibility (L-09); no new document types beyond this question set and its answers.
