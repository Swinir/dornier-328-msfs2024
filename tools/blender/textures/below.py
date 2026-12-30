"""Shows rivets and seams in Blender as the exporter writes them: with the colour of what they lie on.

In the sim DECAL_RIVETS changes the relief only, and DECAL_SEAMS darkens the gaps of seams. Blender's shader cannot
leave the colour below alone, so every strip gets that colour as a corner attribute.
"""
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import barycentric_transform

from blender.decals import ROWS, SHEET_ROWS
from blender.materials import MATERIALS
from blender.textures import pictures

NAME = "below"
SHEETS = ("PAINT_BODY", "PAINT_WINGS")
GAPS = [ROWS[name][0] for name in ("seam", "seam riveted", "lap", "sealant", "hinge", "weld")]


def ground():
    """The triangles of all that decals can lie on: a tree, and each one's corners, texture places and material."""
    points, faces, known = [], [], []
    for thing in [one for one in bpy.context.scene.objects if one.type == "MESH" and one.data.materials]:
        names = [slot.name.split(".")[0] for slot in thing.material_slots]
        if all(MATERIALS.get(name, ("",))[0] in ("decal", "glass", "") for name in names):
            continue
        data, first, layer = thing.data, len(points), thing.data.uv_layers.get("UV1")
        points += [thing.matrix_world @ vertex.co for vertex in data.vertices]
        data.calc_loop_triangles()
        for one in data.loop_triangles:
            corners = [first + number for number in one.vertices]
            uv = [Vector((*layer.data[loop].uv, 0)) for loop in one.loops] if layer else None
            faces.append(corners)
            known.append(([points[corner] for corner in corners], uv, names[min(one.material_index, len(names) - 1)]))
    return BVHTree.FromPolygons(points, faces), known


def colour(place, tree, known, sheets):
    """The colour of the surface nearest to a place."""
    spot, _, number, _ = tree.find_nearest(place)
    corners, uv, name = known[number]
    if name not in sheets or not uv:
        return (*MATERIALS[name][1], 1.0)[:4]
    at = barycentric_transform(spot, *corners, *uv)
    high, wide = sheets[name].shape[:2]
    return sheets[name][int(at.y % 1 * high), int(at.x % 1 * wide)]


def lend():
    """Writes the attribute on every object with rivets or seams."""
    sheets = {}
    for name in SHEETS:
        picture = bpy.data.images.load(str(pictures.folder / ("DO328_%s_ALBD.PNG" % name)), check_existing=True)
        flat = np.empty(len(picture.pixels), np.float32)
        picture.pixels.foreach_get(flat)
        flat = flat.reshape(picture.size[1], picture.size[0], 4)
        sheets[name] = np.where(flat <= 0.04045, flat / 12.92, ((flat + 0.055) / 1.055) ** 2.4)
    tree, known = ground()
    for thing in bpy.context.scene.objects:
        if thing.type == "MESH" and "DECAL_RIVETS" in [slot.name for slot in thing.material_slots]:
            shades = [colour(thing.matrix_world @ one.co, tree, known, sheets) for one in thing.data.vertices]
            layer = thing.data.color_attributes.new(NAME, "FLOAT_COLOR", "POINT")
            layer.data.foreach_set("color", np.float32(shades).ravel())


def wire(made, shader, gaps):
    """Lets a material take that colour, darker in the gaps of seams: `gaps` is the picture node of DECAL_SEAMS."""
    tree = made.node_tree
    shade, mix, uv, split, near, share = (tree.nodes.new("ShaderNode" + kind) for kind in (
        "VertexColor", "Mix", "UVMap", "SeparateXYZ", "Math", "Math"))
    shade.layer_name, mix.data_type = NAME, "RGBA"
    near.operation, share.operation = "COMPARE", "MULTIPLY"
    near.inputs[1].default_value = (min(GAPS) + max(GAPS) + 1) / 2 / SHEET_ROWS
    near.inputs[2].default_value = (max(GAPS) + 1 - min(GAPS)) / 2 / SHEET_ROWS
    for one, other in ((uv.outputs[0], split.inputs[0]), (split.outputs[1], near.inputs[0]),
                       (near.outputs[0], share.inputs[0]), (gaps.outputs[1], share.inputs[1]),
                       (share.outputs[0], mix.inputs["Factor"]), (shade.outputs[0], mix.inputs[6]),
                       (gaps.outputs[0], mix.inputs[7]), (mix.outputs[2], shader.inputs["Base Color"])):
        tree.links.new(one, other)
    for link in list(shader.inputs["Metallic"].links):
        tree.links.remove(link)
    shader.inputs["Metallic"].default_value = 0.0
