"""Finds in the scene where dirt comes from: seams and fasteners (the DECAL_RIVETS strips) and hinges (what moves)."""
import json

import bpy
import numpy as np
from mathutils import Vector

from blender.decals import ROWS, SHEET_ROWS
from blender.textures import noise

# how much dirt a row lets out, and how far apart the sources are taken, in metres
LEAKS = {"seam": (0.55, 0.012), "seam riveted": (0.55, 0.012), "lap": (0.60, 0.012), "hinge": (0.8, 0.02),
         "fasteners": (0.9, 0.10), "screws": (0.7, 0.04), "bolts": (0.8, 0.08), "dome": (0.35, 0.02),
         "sealant": (0.35, 0.02)}
TURNING = ("AILERON", "ELEVATOR", "RUDDER", "FLAPS", "SPOILER")
STEP = 0.45       # metres between the brackets of a hinge: estimate


def seams():
    """Points along the seams and rows of fasteners, as (place, force) in the aircraft's axes."""
    found, names = [], {number: name for name, (number, _, _) in ROWS.items()}
    for thing in sorted(bpy.data.objects, key=lambda one: one.name):
        if thing.type != "MESH" or not any(slot.name.startswith("DECAL_RIVETS") for slot in thing.material_slots):
            continue
        data, turn = thing.data, thing.matrix_world
        layer = data.uv_layers["UV1"].data
        for face in data.polygons:
            corners = [turn @ data.vertices[i].co for i in face.vertices]
            row = names.get(int(np.mean([layer[i].uv[1] for i in face.loop_indices]) * SHEET_ROWS))
            if row not in LEAKS or len(corners) != 4:
                continue
            force, apart = LEAKS[row]
            start, end = (corners[0] + corners[1]) / 2, (corners[2] + corners[3]) / 2
            count = max(1, round((end - start).length / apart))
            found += [(start.lerp(end, (i + 0.5) / count), force) for i in range(count)]
    return found


def hinges():
    """Places on both skins at the brackets of all control surfaces, flaps and spoilers."""
    found, random = [], noise.dice("hinges")
    for thing in sorted(bpy.data.objects, key=lambda one: one.name):
        if thing.type != "MESH" or not str(thing.get("clip", "")).startswith(TURNING):
            continue
        axis = next((key[1]["turn"][0] for key in json.loads(thing["keys"]) if "turn" in key[1]), None)
        if axis is None:
            continue
        way = Vector(axis).normalized()
        runs = [Vector(corner).dot(way) for corner in thing.bound_box]
        count = max(2, round((max(runs) - min(runs)) / STEP))
        turn, out = thing.matrix_world, (thing.matrix_world.to_3x3() @ way).cross(Vector((0, 1, 0))).normalized()
        for i in range(count):
            share = (i + 0.2 + 0.6 * random.random()) / count
            place = turn @ (way * (min(runs) + (max(runs) - min(runs)) * share))
            found += [tuple(place + out * 0.12), tuple(place - out * 0.12)]
    return found
