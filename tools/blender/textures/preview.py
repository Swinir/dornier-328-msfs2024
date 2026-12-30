"""Shows the textures in Blender: puts the picture files on the materials of a scene, and draws sample plates.

As a script it draws samples of the named materials (all repeating ones without names) at a low sun:
  blender -b --factory-startup -P tools/blender/textures/preview.py -- OUT.png [materials] [--size 0.3] [--from FOLDER]
"""
import math
import pathlib
import sys

import bpy

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2]))
from blender import kit, look  # noqa: E402
from blender.materials import MATERIALS  # noqa: E402
from blender.export import textures  # noqa: E402
from blender.textures import below, pictures  # noqa: E402


def dress(names=None):
    """Gives the materials of the scene (or the named ones) their pictures, where the files exist, and the scale at
    which the exporter repeats them."""
    for name in names or [one.name for one in bpy.data.materials if one.name in MATERIALS]:
        made, metres = kit.material(name), textures.tile(name)
        shader = next(node for node in made.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
        link, found = made.node_tree.links.new, {}
        for end, file in textures.pictures(name).items():
            if (pictures.folder / file).is_file():
                found[end] = _picture(made, pictures.folder / file, end in ("ALBD", "EMIS"), metres)
        if "ALBD" in found:
            link(found["ALBD"].outputs[0], shader.inputs["Base Color"])
            if MATERIALS[name][0] == "decal":
                link(found["ALBD"].outputs[1], shader.inputs["Alpha"])
        if "COMP" in found:
            split = made.node_tree.nodes.new("ShaderNodeSeparateColor")
            link(found["COMP"].outputs[0], split.inputs[0])
            link(split.outputs[1], shader.inputs["Roughness"])
            link(split.outputs[2], shader.inputs["Metallic"])
        if "NORM" in found:
            _bend(made, shader, found["NORM"])
        if "EMIS" in found:
            link(found["EMIS"].outputs[0], shader.inputs["Emission Color"])
            shader.inputs["Emission Strength"].default_value = 1.0
        seams = pictures.folder / "DO328_DECAL_SEAMS_ALBD.PNG"
        if name == "DECAL_RIVETS" and seams.is_file():
            below.wire(made, shader, _picture(made, seams, True, metres))
            below.lend()
    for thing in bpy.data.objects:    # paint: 0.6 mm off the skin it would draw a shadow round each rivet
        slots = [slot.name for slot in thing.material_slots]
        if slots and all(MATERIALS.get(name, ("",))[0] == "decal" for name in slots):
            thing.visible_shadow = False


def _picture(made, path, coloured, metres):
    """The node of a picture file, repeated every `metres` where that is given."""
    new = made.node_tree.nodes.new
    node = new("ShaderNodeTexImage")
    node.image = bpy.data.images.load(str(path), check_existing=True)
    node.image.colorspace_settings.name = "sRGB" if coloured else "Non-Color"
    if metres:
        places, scale = new("ShaderNodeTexCoord"), new("ShaderNodeMapping")
        scale.inputs["Scale"].default_value = (1 / metres,) * 3
        made.node_tree.links.new(places.outputs["UV"], scale.inputs[0])
        made.node_tree.links.new(scale.outputs[0], node.inputs[0])
    return node


def _bend(made, shader, picture):
    """The normal map, with its green turned round: Blender wants green up."""
    tree = made.node_tree
    curve, bend = tree.nodes.new("ShaderNodeRGBCurve"), tree.nodes.new("ShaderNodeNormalMap")
    curve.mapping.curves[1].points[0].location = (0, 1)
    curve.mapping.curves[1].points[1].location = (1, 0)
    curve.mapping.update()
    tree.links.new(picture.outputs[0], curve.inputs["Color"])
    tree.links.new(curve.outputs[0], bend.inputs["Color"])
    tree.links.new(bend.outputs[0], shader.inputs["Normal"])


def plate(name, at, size, into):
    """A sample: a plate that bends over like a wing's nose, `size` metres wide."""
    points, faces, uv, steps = [], [], [], 40
    for i in range(steps + 1):
        run = size * 1.25 * i / steps
        turn = max(0.0, run - size * 0.55) / (size * 0.45)
        flat = min(run, size * 0.55)
        y = flat + size * 0.45 * math.sin(turn)
        z = size * 0.45 * (math.cos(turn) - 1)
        points += [(at[0], at[1] - y, z), (at[0] + size, at[1] - y, z)]
        uv.append(run)
    for i in range(steps):
        faces.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
    pairs = [((k % 2) * size, -uv[k // 2]) for face in faces for k in face]
    return kit.mesh("SAMPLE_" + name, points, faces, name, into, uv=pairs, sharp=180)


def samples(path, names, size):
    """Draws plates of the materials side by side, five in a row."""
    into, wide = kit.collection("samples"), min(5, len(names))
    for thing in [one for one in bpy.data.objects if one.name in ("Cube", "Light", "Camera")]:
        bpy.data.objects.remove(thing)
    for number, name in enumerate(names):
        plate(name, ((number % wide) * size * 1.08, -(number // wide) * size * 1.12, 0), size, into)
    dress(names)
    rows = math.ceil(len(names) / wide)
    middle = (wide * size * 0.54, -rows * size * 0.52, -size * 0.1)
    look.scene(1400, 900, 32)
    bpy.data.objects["look_sun"].rotation_euler = (math.radians(66), 0, math.radians(35))
    bpy.data.objects["look_sun"].data.energy = 1.7
    far = max(wide, rows * 1.5) * size * 1.45
    look.shot(path, (middle[0], middle[1] - far * 0.62, far * 0.78), middle, 1400,
              int(1400 * min(1, rows / wide * 0.9)), 50, 32)


if __name__ == "__main__":
    ARGS = sys.argv[sys.argv.index("--") + 1:]
    if "--from" in ARGS:
        pictures.folder = pathlib.Path(ARGS.pop(ARGS.index("--from") + 1)).resolve()
        ARGS.remove("--from")
    WIDTH = 0.3
    if "--size" in ARGS:
        WIDTH = float(ARGS.pop(ARGS.index("--size") + 1))
        ARGS.remove("--size")
    samples(pathlib.Path(ARGS[0]).resolve(), ARGS[1:] or [n for n, one in MATERIALS.items() if one[0] == "tile"], WIDTH)
