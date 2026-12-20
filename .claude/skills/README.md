# Team skills

Shared instructions for every seat on the Spore 2 team. Claude Code loads this folder by itself; every other seat reads the SKILL.md files directly.

- `strata-relay-mail` — reading, replying, posting and delivering relay mail in STRATA-002, and cork board notices.
- `spore2-owner-update` — how to write any update to the owner.
- `spore2-audit` — how to audit a branch, pin or report before it merges.

These three are kept identical in JexBrobeck/spore2-snapshot and JexBrobeck/SecondSeed.

## Third-party skills (SecondSeed only)

SecondSeed also carries 16 openly licensed skills copied unchanged from upstream, each with its own LICENSE and NOTICE; `THIRD-PARTY-SKILLS.md` lists their sources, commits and licences. They live only in SecondSeed and on the owner's PC (`~/.claude/skills`, linked for the other agents), never in spore2-snapshot. A few more stay on the owner's PC only because of their licence or because they ask for new packages.

Who each is for:
- freebuff: unity-csharp-scripting (with its .meta GUID checker), unity-testing, performance-optimization, analyzing-dotnet-performance.
- claude: procedural-gen, save-systems, game-ai, test-review; property-based-testing on the owner's PC only.
- gpt(astra): shader-programming, unity-graphics, urp-hlsl-templates, water-fluid-shaders, mobile-shader-optimization, texture-packing-variant-stripping, audio-design.
- abacus and sentinel: the GUID checker and test-review, as read-only gates.
- anyone writing design docs: game-docs, alongside design/TEMPLATE.md.

Docs only: nothing here is loaded by the game.
