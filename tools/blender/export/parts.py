"""Writes the glTF files of one part of the aircraft: its levels of detail, nearest first."""
import bpy
import numpy as np

from blender.export import far, files, levels, looks, scene, tints
from model import document, modular

COLLECTIONS = {  # part -> the collections of the Blender scene that make it
    "Body": ("body",), "Wing": ("wing",), "Tail": ("tail",), "Nacelle": ("nacelle",), "Propeller": ("propeller",),
    "Gear": ("gear",), "Cockpit": ("cockpit",), "Seats": ("seats",), "Panels": ("panels",),
    "Cabin": ("cabin",)}

UNSHADED = 0.3  # square metres of a material in a part: the baked shade of less is hardly seen, an estimate


def things_of(part):
    return [thing for name in COLLECTIONS[part] if name in bpy.data.collections
            for thing in bpy.data.collections[name].all_objects if thing.type in ("MESH", "EMPTY")]


def folder_of(aircraft, part):
    return aircraft / "attachments" / modular.COMPANY / part / "model"


def fewer_materials(plan, inside, steps):
    """Joins materials that are nearly the same. Inside, one that covers little surface also goes without the baked
    shade, which would make it a second material beside the one that the panels and the cabin have. `steps` are the
    levels of the plan: they say how many materials stay."""
    joined, area = looks.JOINED_INSIDE if inside else looks.JOINED, {}
    shapes = [one.shape for items in plan for one in items if one.shape is not None and len(one.shape)]
    for shape in shapes:
        shape.material[:] = [joined.get(name, name) for name in shape.material]
    for number, items in enumerate(plan):
        for one in items:
            if one.shape is not None:
                tints.paint(one.shape, number)
        levels.fewer_materials(items, steps[number].materials)
    if not inside:
        return
    for shape in [one.shape for one in plan[0] if one.shape is not None and len(one.shape)]:
        sizes = shape.areas()
        for name in set(shape.material):
            area[name] = area.get(name, 0.0) + sizes[shape.material == name].sum()
    small = [name for name, size in area.items() if size < UNSHADED]
    for shape in shapes:
        shape.uv2[np.repeat(np.isin(shape.material.astype(str), small), 3)] = np.nan


def write(part, aircraft, clickable=()):
    """Writes the part's files into the aircraft's folder; returns a row for each: (file, triangles, vertices)."""
    things = things_of(part)
    if not things:
        return []
    for thing in things:
        thing.hide_viewport = False  # a hidden object has no modifiers applied
    scene.at_rest(things)
    inside = modular.PARTS[part] == "interior"
    steps = levels.INSIDE if inside else levels.OUTSIDE
    plan = levels.make(things, steps, clickable)
    last = far.last(plan[-1], part.upper())
    fewer_materials(plan, inside, steps)
    plan.append(last)
    folder, rows = folder_of(aircraft, part), []
    for old in folder.glob("Do328_*"):
        old.unlink()
    for number, items in enumerate(plan):
        moving = number < len(plan) - 1
        tree = scene.tree(part.upper(), items)
        made = files.build(tree, modular.TEXTURES, inside, moving)
        name = "Do328_%s_LOD%02d" % (part.upper(), number)
        model, data = made.finish(name + ".bin")
        document.write(folder, name, (model, data))
        rows.append((name, levels.triangles(items), modular.vertices_of(model)))
    return rows
