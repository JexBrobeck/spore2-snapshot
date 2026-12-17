# OWNER-DESIGN-001: the game, from the owner's design session (2026-12-16/17)

The owner's answers, recorded by the Director. This is the design of record for the Unity restart (DIR-D441). Where a line says "owner", it is his choice; nothing here is a suggestion to reopen without his say.

## What the game is
- You watch a living planet evolve on its own and meddle with it. The fun is seeing life you did not design appear.
- Two sides, designed together and built in thin slices: a **god side** (raining meteors, lightning, seeding and shaping life) and a **creature side** (inhabit any creature and live its life).
- Both sides touch the same simulation: a meteor and a creature's bite change the same world.

## Time
- While you inhabit a creature, the world near you slows to the creature's pace; the rest of the planet keeps running in rough form. When you leave, time speeds up again and your creature's choices become part of its lineage's history.

## Platform and engine
- PC first. Phone later, as a lighter god-view version at most.
- **Unity**, written in C#. Chosen for C# in plain text (cloud team edits through GitHub), its large asset store (creature rigs, terrain, water, sky) and its support for very many creatures. Unity Personal is free under $200,000 a year.
- No asset store item provides genetics or evolution; the team builds those.

## The planet and space
- One planet in the first slice: round, walkable all the way around, about **10 km radius** (about 60 km around), room for 8 to 12 biomes; a creature crosses a biome in 10 to 20 minutes. Size is one setting, tuned by play.
- **Space travel is in the full game at launch**, and the galaxy is **endless from day one**, No Man's Sky style. Species you evolve can explore and spread; you can also start life in a far system and watch it expand over millennia, zooming in to take over any creature at any time.
- Simulation rule for an endless galaxy: a planet is generated the first time it is seen and stays lifeless until life reaches it; only planets with life keep evolving while you are away, rougher the farther they are; a fixed number run at full detail, the rest in summary (populations, speciation, building culture drift), filling back in when you return.

## God powers
- Two modes: **earned** powers in the main game, and a **sandbox** with no limits.
- Influence comes from life: the more life and the more varied, the more influence. Wiping out half the world leaves you weaker for a while. Intelligent species that notice you may worship or fear you, which feeds civilisation.
- A new game starts with **terraforming**: a set amount of influence to bring a young planet into balance. Run out before it is balanced and you start a new save.
- The god side does only god things; it never places buildings.

## The creature side
- Goal: survive and have young, broken into **tasks from the creature's needs and wants** (find water, find food, explore the ridge). Desires, dreams and trauma shape the tasks.
- When you take over, the tasks are yours to complete as you see fit, and you are rewarded for living the way that creature wants to live (an explorer is rewarded for travelling).
- **Parenting evolves**: teaching young skills and protecting them until they can protect themselves is an evolutionary option; some species do not protect their young. Quests emerge from all this; none are written.
- **The mind has three layers**: drives set by genes (hunger, thirst, fear, curiosity, care for young); memory that reshapes the drives (a near-drowning becomes fear of water; a good hunting ground becomes a place to return to); and a small learned part that picks how to do each task. The game can explain why: "she's afraid of the river because her mother drowned there."
- When your creature dies you can jump into one of its children or pull back to the god view.

## Civilisation and building
- **No DLC, no paid expansions.** The full game is the only product.
- **Civilisation is emergent from the start.** Several intelligent species may appear, or none.
- **Only creatures build.** What you can build while inhabiting a creature is what its species knows.
- Building is a **mix**: things stood up (posts, walls, roofs) snap together from pieces; things dug or piled (burrows, mounds, towers, terraces) are shaped freely in the ground.
- Buildings must **not look cookie-cutter**. Each species has a **building culture** passed down like a second set of genes: curved or straight, symmetry, height, favourite material, decoration; the builder's body sets the scale (a long-necked species builds tall narrow doors). Pieces are generated from those traits, not a fixed library, so styles drift and split.
- Buildings stay on the world and erode into ruins. How wear works is decided later, once building works.

## Shape of play
- **Endless**, with a **chronicle**: species that rose and died, civilisations, wars and their ruins. Milestones mark moments without ending the game.
- **Single player**: every player has their own galaxy.
- **Stylised**: painterly, bold shapes, strong colour, made so weird generated things belong together. Store assets are used as parts and textures, reshaped by genes and building culture.

## The first slice
One small planet with a starting pool of influence: terraform it toward balance; seed simple life and watch it spread and split into a few species on fast time; drop a meteor; jump into a survivor and do one task its needs give it, such as finding water. No buildings, space or civilisation yet. The slice proves the god side, evolution and inhabiting a creature work together.

## Team setup (owner-approved)
- The Unity project lives on the owner's PC; a Claude Code session there with a Unity MCP connection works inside the editor (scenes, prefabs, test runs).
- GitHub stores scenes as text for review, with Git LFS for large art; the Unity repo is new and private (asset store licences).
- Cloud seats write C# and tests on branches through the relay, as today. Duet audits before anything merges.

## Still open
What happens to the browser build beyond the freeze; the game's name (Spore is a trademark); sound; how wear works.
