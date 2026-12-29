"""Writes the glTF files of one part of the aircraft: its levels of detail, nearest first."""
import bpy

from blender.export import far, files, levels, scene
from model import document, modular

COLLECTIONS = {  # part -> the collections of the Blender scene that make it
    "Body": ("body",), "Wing": ("wing",), "Tail": ("tail",), "Nacelle": ("nacelle",), "Propeller": ("propeller",),
    "Gear": ("gear",), "Cockpit": ("cockpit",), "Panels": ("panels",), "Cabin": ("cabin",)}


def things_of(part):
    return [thing for name in COLLECTIONS[part] if name in bpy.data.collections
            for thing in bpy.data.collections[name].all_objects if thing.type in ("MESH", "EMPTY")]


def folder_of(aircraft, part):
    return aircraft / "attachments" / modular.COMPANY / part / "model"


def write(part, aircraft, clickable=()):
    """Writes the part's files into the aircraft's folder; returns a row for each: (file, triangles, vertices)."""
    things = things_of(part)
    if not things:
        return []
    for thing in things:
        thing.hide_viewport = False  # a hidden object has no modifiers applied
    scene.at_rest(things)
    inside = modular.PARTS[part] == "interior"
    plan = levels.make(things, levels.INSIDE if inside else levels.OUTSIDE, clickable)
    plan.append(far.last(plan[-1], part.upper()))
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
