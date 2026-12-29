"""What every part of the aircraft is made with in Blender: objects, materials, hinges, animations and checks.

Axes: x to the right wing, y forward, z up, metres. The nose is at y = 0 and the row of cabin windows at z = 0.
"""
import json
import math
import pathlib
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

TOOLS = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(TOOLS))
from blender.materials import LENS_ALPHA, MATERIALS  # noqa: E402


def material(name):
    """The named material, with a look good enough for pictures."""
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    kind, colour, metal, rough = MATERIALS[name]
    made = bpy.data.materials.new(name)
    made.use_nodes = True
    shader = next(node for node in made.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value = (*colour, 1)
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = rough
    if kind in ("glass", "windscreen"):
        shader.inputs["Alpha"].default_value = LENS_ALPHA.get(name, 0.25)
    if kind == "light":
        shader.inputs["Emission Color"].default_value = (*colour, 1)
        shader.inputs["Emission Strength"].default_value = 1.0
    made.diffuse_color = (*colour, 1)
    return made


def collection(name):
    """The collection of a part, empty: a second run starts fresh."""
    if name in bpy.data.collections:
        for thing in list(bpy.data.collections[name].all_objects):
            bpy.data.objects.remove(thing)
        return bpy.data.collections[name]
    made = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(made)
    return made


def put(thing, into, parent=None, at=(0, 0, 0)):
    """Links an object into a collection with its origin at a place given in its parent's axes."""
    into.objects.link(thing)
    thing.parent = parent
    thing.location = at
    return thing


def mesh(name, points, faces, materials, into, parent=None, at=(0, 0, 0), slots=None, uv=None, sharp=35.0):
    """An object from points (already relative to its origin) and faces. `materials` is a name or a list, `slots`
    a material number per face, `uv` a pair per face corner in the faces' order. Edges sharper than `sharp`
    degrees stay hard."""
    data = bpy.data.meshes.new(name)
    data.from_pydata([tuple(map(float, p)) for p in points], [], [tuple(map(int, f)) for f in faces])
    for one in [materials] if isinstance(materials, str) else materials:
        data.materials.append(material(one))
    if slots is not None:
        data.polygons.foreach_set("material_index", np.asarray(slots, np.int32))
    if uv is not None:
        data.uv_layers.new(name="UV1").data.foreach_set("uv", np.asarray(uv, np.float32).ravel())
    data.shade_smooth()
    data.set_sharp_from_angle(angle=math.radians(sharp))
    data.update()
    made = put(bpy.data.objects.new(name, data), into, parent, at)
    if uv is None:
        box_uv(made)
    return made


def box_uv(thing, scale=1.0):
    """Texture coordinates in metres, seen along the axis each face looks at most."""
    data = thing.data
    layer = data.uv_layers.get("UV1") or data.uv_layers.new(name="UV1")
    points = np.empty(len(data.vertices) * 3, np.float32)
    data.vertices.foreach_get("co", points)
    points = points.reshape(-1, 3) * scale
    corners = np.empty(len(data.loops), np.int32)
    data.loops.foreach_get("vertex_index", corners)
    normals, sizes = np.empty(len(data.polygons) * 3, np.float32), np.empty(len(data.polygons), np.int32)
    data.polygons.foreach_get("normal", normals)
    data.polygons.foreach_get("loop_total", sizes)
    axis = np.repeat(np.abs(normals.reshape(-1, 3)).argmax(1), sizes)
    pairs = np.array([[1, 2], [0, 2], [0, 1]])[axis]
    layer.data.foreach_set("uv", np.take_along_axis(points[corners], pairs, 1).ravel())


def pivot(name, into, parent=None, at=(0, 0, 0), turn=None):
    """An empty that other objects hang on: a hinge. `turn` is an optional 3x3 rotation of its axes."""
    made = put(bpy.data.objects.new(name, None), into, parent, at)
    made.empty_display_size = 0.05
    if turn is not None:
        made.rotation_euler = Matrix(turn).to_euler()
    return made


def moves(thing, clip, keys):
    """Says how an object moves: `keys` is [(percent, {"turn": (axis, degrees), "slide": (x, y, z)}), ...] in the
    object's own axes, from its rest. Parts that move together share the clip's name. One clip per object: hang
    an object on a pivot to give it a second one. Keys further than 120 degrees apart need one between them."""
    thing["clip"] = clip
    thing["keys"] = json.dumps(keys)
    rest = thing.matrix_basis.copy()
    thing["rest"] = json.dumps([list(row) for row in rest])


def pose(clips):
    """Puts moving objects where they are at a percentage: pose({"GEAR": 40}). Others stay."""
    for thing in bpy.data.objects:
        if thing.get("clip") in clips:
            at, keys = clips[thing["clip"]], json.loads(thing["keys"])
            thing.matrix_basis = Matrix(json.loads(thing["rest"])) @ between(keys, at)
    bpy.context.view_layer.update()


def between(keys, at):
    """The movement at a percentage, between the keys on both sides of it."""
    def matrix(move):
        axis, degrees = move.get("turn", ((0, 0, 1), 0))
        return Matrix.Translation(move.get("slide", (0, 0, 0))), Matrix.Rotation(math.radians(degrees), 4, Vector(axis))
    before = max((key for key in keys if key[0] <= at), key=lambda key: key[0], default=keys[0])
    after = min((key for key in keys if key[0] >= at), key=lambda key: key[0], default=keys[-1])
    (slide, turn), (slide2, turn2) = matrix(before[1]), matrix(after[1])
    share = 0 if after[0] == before[0] else (at - before[0]) / (after[0] - before[0])
    mixed = turn.to_quaternion().slerp(turn2.to_quaternion(), share)
    return Matrix.Translation(slide.translation.lerp(slide2.translation, share)) @ mixed.to_matrix().to_4x4()
