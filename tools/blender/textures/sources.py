"""Finds where dirt comes from: seams and fasteners (the DECAL_RIVETS strips), hinges (what moves), the engines'
drains and vents (nacelle/openings.py)."""
import json
import math

import bpy
import numpy as np
from mathutils import Vector

from blender.decals import ROWS, SHEET_ROWS
from blender.nacelle import openings, shape
from blender.textures import noise

# how much dirt a row lets out, and how far apart the sources are taken, in metres
LEAKS = {"seam": (0.55, 0.012), "seam riveted": (0.55, 0.012), "lap": (0.60, 0.012), "hinge": (0.8, 0.02),
         "fasteners": (0.9, 0.10), "screws": (0.7, 0.04), "bolts": (0.35, 0.16), "dome": (0.35, 0.02),
         "sealant": (0.35, 0.02)}
TURNING = ("AILERON", "ELEVATOR", "RUDDER", "FLAPS", "SPOILER")
# The air leaves grey dirt behind these vents on the right flank of both nacelles: photo 8634859. Place behind the
# propeller and above its axis, height, length of the stain, force
_grille, _inlet = openings.GRILLE, openings.on_flank(1)[-1]
STAINS = ((_grille[0] + _grille[2] / 2, _grille[1], _grille[3], 0.45, 0.42),
          (_inlet.aft + max(_inlet.outline)[0], _inlet.z, 0.130, 0.55, 0.16))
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


def drains():
    """What drips from under the engines and is dragged backwards: (place, length, force). Photo 2315835 shows a brown
    trace behind the lip in the belly's square cover; the lengths behind the other drains are estimates."""
    under = [(aft, across, 0.60, 0.55) for aft, across in openings.DRAINS] + [(*openings.LIP, 0.35, 0.60)]
    under += [(one.aft + 0.06, across, 0.40, 0.30) for one in openings.under() for across in (-0.08, 0.02, 0.10)]
    found = []
    for side in (-1, 1):
        middle = np.array(shape.place(side))
        found += [(tuple(middle + shape.skin(aft, math.pi - across / 0.6)), long, force)
                  for aft, across, long, force in under]
        found += [(tuple(middle + shape.skin(aft, float(shape.turn_at(aft, z, flank)))), 0.30, 0.35)
                  for flank in (-1, 1) for aft, z in (openings.DRAIN_HOLE,)]
    return found
