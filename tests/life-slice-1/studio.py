"""Build, verify and photograph the grown meshes in Blender 4.5 or 5.3.

After studio-export.mjs, run Blender in background with --factory-startup,
--disable-autoexec, --python-exit-code 2 and --python studio.py -- DIR build.
Use "verify", "proof" or "render" on a reopened Growth.blend. No scripts,
external textures, simulation state or drivers are needed to open this file.
"""
import json
import sys
from pathlib import Path

import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index("--") + 1:]
folder, action = Path(args[0]).resolve(), args[1]
names = ["Shore", "Current", "Reef"]
records = [json.loads((folder / f"growth-{i}.json").read_text(encoding="utf-8"))
           for i in range(3)]
default = "01   /   Growth studies"
readme = """GROWTH STUDIES    /    Second Spore

All three studies grew for 32 steps from separate authored programs.
They are examples of development. No population selection produced them.

Choose a scene at the top right to see a single study. Press F12 for a
studio render. The three portrait scenes share mesh data with the group.
Save a copy or make a mesh single-user before trying destructive edits.

To trace a patch of the surface, select a creature and enter Edit Mode.
In Vertex Groups, deselect all vertices and select the group for a site.
S18   R21   C1 means site 18, birth rule 21, first copy at this parent.
The matching site can share a rule across several parents. These labels
count from 1. The JSON indices and paths below count from 0. The seed is
step 0. A birth rule identifies a bud and does not describe all later changes.

Each model has one mesh. Point data includes Pigment in linear RGB, Site
(numbered from 1), Birth rule (0 for seed) and Finish (0 skin, 1 edge,
2 gloss, 3 fibre). Each vertex has a single local site attribution. At a
smooth seam several sites contribute to the shape. Gloss and colour are
art direction. A reflective spot alone says nothing about sensing ability.

The other texts record each growth program, paid tissue graph, energy
ledger and ancestry at export. Each growth distance is 0.1 studio units.
Grouped positions are for display. Original (x,y,z) maps to (x,-z,y).
The meshes are editable studies. Changes in Blender do not alter the game.
"""


def triples(a):
    return zip(a[::3], a[1::3], a[2::3])


def nodes_for(block):
    if bpy.app.version < (5, 0, 0):
        block.use_nodes = True
    return block.node_tree.nodes


def make_material(name, color, rough, gloss=False, pigment=False):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    nodes = nodes_for(mat)
    bsdf = nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = rough
    if gloss:
        bsdf.inputs["Coat Weight"].default_value = .54
        bsdf.inputs["Coat Roughness"].default_value = .12
    elif pigment:
        bsdf.inputs["Subsurface Weight"].default_value = .035
        bsdf.inputs["Subsurface Radius"].default_value = (.06, .02, .01)
    if pigment:
        vc = nodes.new("ShaderNodeVertexColor")
        vc.layer_name = "Pigment"
        vc.location = (bsdf.location.x - 275, bsdf.location.y)
        mat.node_tree.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def create_study(data, materials):
    j = data["variant"]
    title = names[j]
    positions = [(x * .1, -z * .1, y * .1) for x, y, z in triples(data["position"])]
    faces = list(triples(data["index"]))
    mesh = bpy.data.meshes.new(title + "   /   Growth surface")
    mesh.from_pydata(positions, [], faces)
    mesh.update()
    if mesh.validate():
        raise ValueError("Invalid mesh " + title)
    ob = bpy.data.objects.new(title, mesh)
    for mat in materials:
        mesh.materials.append(mat)
    mesh.polygons.foreach_set("material_index", [int(data["finish"][a] == 2) for a, b, c in faces])
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    attr = mesh.color_attributes.new(name="Pigment", type='FLOAT_COLOR', domain='POINT')
    rgba = [channel for rgb in triples(data["color"]) for channel in (*rgb, 1.)]
    attr.data.foreach_set("color", rgba)
    mesh.color_attributes.active_color = attr
    for name, values in [
        ("Site", [i + 1 for i in data["site"]]),
        ("Birth rule", [(data["origins"][i]["rule"] or 0) + 1 if i else 0 for i in data["site"]]),
        ("Finish", data["finish"])
    ]:
        mesh.attributes.new(name=name, type='INT', domain='POINT').data.foreach_set("value", values)
    mesh.normals_split_custom_set_from_vertices([(x, -z, y) for x, y, z in triples(data["normal"])])
    groups = [[] for site in data["origins"]]
    for v, i in enumerate(data["site"]):
        groups[i].append(v)
    for indices, site in zip(groups, data["origins"]):
        label = f"S{site['index'] + 1:02d}"
        if site["rule"] is None:
            label += "   Seed"
        else:
            label += f"   R{site['rule'] + 1:02d}   C{site['copy'] + 1}"
        ob.vertex_groups.new(name=label).add(indices, 1, "REPLACE")
    ob["Growth steps"] = data["graph"]["age"]
    ob["Sites"] = len(groups)
    ob["Program"] = j
    ob["Packed SHA256"] = data["sha256"]
    ob["Studio name"] = title
    ob.location.z = .001 - min(v[2] for v in positions)
    info = {k: data[k] for k in ["variant", "sha256", "tissues", "origins", "graph", "program"]}
    bpy.data.texts.new(f"{j+1:02d}   /   {title}.json").write(json.dumps(info, indent=2))
    return ob


def look_at(ob, target):
    ob.rotation_euler = (Vector(target) - ob.location).to_track_quat('-Z', 'Y').to_euler()


def new_collection(sc, name):
    co = bpy.data.collections.new(name)
    sc.collection.children.link(co)
    return co


def studio(sc, studies, floor, world, single=None):
    sc.unit_settings.system = 'NONE'
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 48
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 4
    sc.cycles.diffuse_bounces = 2
    sc.render.resolution_x, sc.render.resolution_y = (2560, 1344) if single is None else (1680, 1344)
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGB'
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    sc.world = world
    collection = new_collection(sc, "Grown forms")
    set_ = new_collection(sc, "Studio")
    rig = new_collection(sc, "Lighting and camera")
    rig.hide_select = True
    set_.hide_select = True
    for ob in studies:
        collection.objects.link(ob)
    if single is None:
        for ob, x, y, angle in zip(studies, [-3.45, .60, 3.89], [-.08, .78, -.38], [-.52, -1.91, -2.29]):
            ob.location.x, ob.location.y = x, y
            ob.rotation_euler.z = angle
    pl = bpy.data.objects.new("Oyster ground", floor)
    set_.objects.link(pl)
    cam = bpy.data.cameras.new("Portrait" if single is not None else "Group")
    cam.type = 'ORTHO'
    camera = bpy.data.objects.new("Field camera", cam)
    rig.objects.link(camera)
    sc.camera = camera
    if single is None:
        direction = (0, -14, 7.75)
        size = 1.95
    else:
        direction = [(4, -8, 3.05), (6, -7, 6.4), (3.8, -7, 3.4)][single]
        size = 1.
    camera.location = direction
    look_at(camera, (0, 0, 0))
    rot = camera.rotation_euler.to_matrix()
    # Fit the actual projected vertices. Each portrait keeps room above and
    # below, regardless of where the tips or the lowest point landed.
    pts = [rot.transposed() @ (ob.rotation_euler.to_matrix() @ v.co + ob.location)
           for ob in studies for v in ob.data.vertices]
    cx, cy, cz = [(max(axis) + min(axis)) / 2 for axis in zip(*pts)]
    width, height = [max(axis) - min(axis) for axis in list(zip(*pts))[:2]]
    aspect = sc.render.resolution_x / sc.render.resolution_y
    cam.ortho_scale = max(width, height * aspect) * (1.12 if single is None else 1.17)
    center = rot @ Vector((cx, cy - height * .025, cz))
    camera.location = center + Vector(direction)
    target = Vector((0, 0, 1.1))
    for name, pos, color, power, radius in [
        ("Warm key", (2, -3, 5), (1, .82, .66), 510, 4.2),
        ("Soft front", (4, -4, 1), (.66, .8, 1), 165, 3.8),
        ("Skylight", (-4, 1, 3), (.52, .83, 1), 330, 3.5),
        ("Rim", (0, 3, 2.7), (1, .66, .39), 390, 2.4)
    ]:
        lamp = bpy.data.lights.new(name, 'AREA')
        lamp.energy = power * size ** 2
        lamp.shape = 'DISK'
        lamp.size = radius * size
        lamp.color = color
        ob = bpy.data.objects.new(name, lamp)
        rig.objects.link(ob)
        ob.location = Vector(pos) * size + target
        look_at(ob, target)
    sc.view_layers[0].objects.active = studies[0]


def build():
    target = folder / "Growth.blend"
    if target.exists():
        raise FileExistsError(target)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.name = default
    guide = bpy.data.texts.new("00   /   Start here")
    guide.write(readme)
    guide.cursor_set(0)
    world = bpy.data.worlds.new("Morning haze")
    bg = nodes_for(world)["Background"]
    bg.inputs["Color"].default_value = (.42, .62, .72, 1)
    bg.inputs["Strength"].default_value = .5
    mats = [make_material("Tissue", (.03, .28, .22), .53, pigment=True),
            make_material("Reflective tissue", (.06, .08, .07), .165, True, True)]
    floor = bpy.data.meshes.new("Studio floor")
    floor.from_pydata([(-100, -100, 0), (100, -100, 0), (100, 100, 0), (-100, 100, 0)],
                      [], [(0, 1, 2, 3)])
    floor.materials.append(make_material("Oyster", (.53, .49, .4), .8))
    studies = [create_study(d, mats) for d in records]
    for i, study in enumerate(studies):
        portrait = bpy.data.scenes.new(f"{i+2:02d}   /   {names[i]}")
        studio(portrait, [study.copy()], floor, world, i)
    studio(sc, studies, floor, world)
    bpy.context.view_layer.update()
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'TEXT_EDITOR':
                area.spaces.active.text = guide
            if area.type != 'VIEW_3D' or screen != bpy.context.screen:
                continue
            space = area.spaces.active
            space.shading.type = 'SOLID'
            space.shading.color_type = 'VERTEX'
            space.shading.light = 'STUDIO'
            space.shading.show_cavity = True
            space.shading.cavity_type = 'WORLD'
            space.shading.show_shadows = True
            space.overlay.show_floor = False
            space.overlay.show_axis_x = False
            space.overlay.show_axis_y = False
            space.overlay.show_extras = False
            space.overlay.show_cursor = False
            space.overlay.show_relationship_lines = False
            space.overlay.show_text = False
            space.region_3d.view_perspective = 'CAMERA'
            space.region_3d.view_camera_zoom = 14.
            space.region_3d.view_location = (0, 0, 1)
            space.region_3d.view_distance = 12
    bpy.ops.wm.save_as_mainfile(filepath=str(target), compress=True)


def verify():
    assert len(bpy.data.scenes) == 4 and bpy.context.scene.name == default
    assert len(bpy.data.texts) == 4 and not any(t.use_module for t in bpy.data.texts)
    for sc in bpy.data.scenes:
        subjects = [o for o in sc.objects if "Program" in o]
        assert len(subjects) == (3 if sc.name == default else 1)
        assert sc.camera is not None
        for ob in subjects:
            j = ob["Program"]
            data = records[j]
            mesh = ob.data
            assert mesh == bpy.data.objects[names[j]].data
            assert len(mesh.polygons) == data["triangles"]
            assert len(mesh.vertices) == len(data["site"])
            assert len(ob.vertex_groups) == len(data["origins"])
            assert mesh.has_custom_normals and ob["Packed SHA256"] == data["sha256"]
            assert all(tuple(p.vertices) == f for p, f in zip(mesh.polygons, triples(data["index"])))
            assert all(p.material_index == int(data["finish"][p.vertices[0]] == 2) for p in mesh.polygons)
            for i, v in enumerate(mesh.vertices):
                x, y, z = data["position"][3*i:3*i+3]
                assert (v.co - .1 * Vector((x, -z, y))).length < 1e-6
                assert v.groups[0].group == data["site"][i] and len(v.groups) == 1
                assert mesh.attributes["Site"].data[i].value == data["site"][i] + 1
                assert mesh.attributes["Finish"].data[i].value == data["finish"][i]
                rgb = mesh.color_attributes["Pigment"].data[i].color[:3]
                assert tuple(rgb) == tuple(data["color"][3*i:3*i+3])
            print("VERIFIED", sc.name, ob.name, len(mesh.polygons), data["sha256"])


if action == "build":
    build()
elif action in {"verify", "proof", "render"}:
    verify()
    if action != "verify":
        for i, sc in enumerate(bpy.data.scenes):
            if len(args) > 2 and str(i) not in args[2:]:
                continue
            if action == "proof":
                sc.render.resolution_percentage = 48
                sc.cycles.samples = 7
            tag = "Group" if not i else names[i-1]
            output = folder / f"{action}-{tag}.png"
            if output.exists():
                raise FileExistsError(output)
            sc.render.filepath = str(output)
            bpy.ops.render.render(write_still=True, scene=sc.name)
else:
    raise ValueError(action)
