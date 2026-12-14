# T36 · Tracing a grown surface

Three separate, authored programs grew for 32 steps in the existing interpreter. The geometry is a read-only view of paid tissue. Blender is optional for asset inspection. No paid add-ons, textures, imports from Blender, game changes or save changes are involved.

## Try one inherited change and one local injury

Run `node tests/life-slice-1/origins.mjs`. Each development path records its parent path and a triple of age at execution, rule index and copy index. A bud created at age 12 appears at the end of step 13. Subsequent thickening and routes can involve other instructions. Studio names below are numbered from one.

In Shore, rule 21 made sites 18 and 19 from site 16 in one mirrored group. Changing the lateral offset from 5 to 8 and growing a fresh body moved them to +8 and −8. Only those two sites differed. Composition and energy stayed identical. Releasing five sense units at site 18 in a separate copy removed its gloss and credited five units of debris. Site 19 and the genome stayed unchanged. Gloss is an artistic interpretation of dense sense tissue and does not establish sight.

The same instruction can run at multiple parents. Rule 13 produced sites 12 through 15 at four distinct parents. The site table separates repeated execution from copies at a shared parent. These controlled comparisons establish development and local damage. They do not demonstrate long-term evolution.

## Reproduce the asset review

Run in a fresh output directory. Use the Blender executable for your installation. For example in PowerShell, with `$blender` set to its full path, from the project root

```powershell
$d = Join-Path $env:TEMP ('grown-' + [guid]::NewGuid())
node tests/life-slice-1/skin.mjs
node tests/life-slice-1/origins.mjs
node tests/life-slice-1/studio-export.mjs $d
& $blender --background --factory-startup --disable-autoexec --threads 4 --python-exit-code 2 --python tests/life-slice-1/studio.py -- $d build
& $blender --background --factory-startup --disable-autoexec --threads 4 "$d\Growth.blend" --python-exit-code 2 --python tests/life-slice-1/studio.py -- $d verify
& $blender --background --factory-startup --disable-autoexec --threads 4 "$d\Growth.blend" --python-exit-code 2 --python tests/life-slice-1/studio.py -- $d render
```

Use `proof 0` instead of `render` for a small group preview. The saved project contains a group scene and three linked portrait scenes with a start guide and three JSON records in the Text Editor. Vertex groups use S for site, R for birth rule and C for copy at that parent. Each vertex maps to one site for picking. Smooth join positions may reflect more than one contributor.

| Study | Sites | Triangles | Packed bytes | SHA-256 of packed arrays |
| --- | ---: | ---: | ---: | --- |
| Shore | 36 | 21,216 | 538,608 | 8e1ea493e107db6e825a1ecb9397a39dfb27a8652b0b241e2ce89188960da7bb |
| Current | 44 | 21,298 | 536,174 | 486f4a724e6fd871b4c1f09b5bb85a65de0e913211089a108a1725b8e439052a |
| Reef | 36 | 16,512 | 419,032 | dbc657406a005a10c2a10aca48dcd57768af1cbcac676b14044d29be12c23343 |

On Windows with Node 26.15.0, Blender 5.3.1 and portable 4.5.17 each created and reopened the scene. Each compared positions after the studio transform, indices, pigment, gloss assignments, site groups and finish codes with the exported arrays. Verification checks custom normals are present. Blender stores them in its own encoding. Blender 5.3.1 rendered the group and all three portraits in Cycles on CPU. Studio file hashes depend on the Blender build and file metadata. Compare the packed buffers above instead.

This is a geometry review. The desktop frame budgets and T37 live promotion still require independent tests.
