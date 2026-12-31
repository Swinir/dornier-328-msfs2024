"""Which faces lie on the sheet of touched.py: gathered into one mesh to draw on, and given their places afterwards."""
import json
import re

import bpy
import numpy as np

from blender import kit
from blender.materials import MATERIALS

NAME = "TOUCHED"
WANTED = re.compile(r"COCKPIT_(YOKE_[LR]|YOKE_(SWITCHES|TRIM|AP_DISC|TCS)_[LR]|COLUMN_[LR]|TILLER|SEAT_[LR]_HARNESS|PEDAL_[LR]_[A-Z]+)$|"
                    r"PANELS_(LEVER_.*|DRUM|PUMP_COVER)$")
SOFT = ("BELT", "FABRIC", "SHEEPSKIN", "LEATHER", "CARPET", NAME)    # cloth keeps its repeating pictures, and so does
THREAD = ("PLASTIC_GREY", "HARNESS")     # the thread in the belts: this material on things with that name
SHIFT = 4.0          # metres added to places while they are baked: nothing can shine less than black


def wanted(thing):
    return thing.type == "MESH" and bool(WANTED.match(thing.name))


def remember(thing):
    """Which paint each face has, as numbers of a list that the mesh keeps; -1 for cloth, glass and lamps."""
    data, thread = thing.data, THREAD[1] in thing.name
    names = [slot.name if slot else "" for slot in data.materials]
    slots = np.empty(len(data.polygons), np.int32)
    data.polygons.foreach_get("material_index", slots)
    layer = data.attributes.get("paint")
    if layer is None:
        fit = [MATERIALS.get(name, ("",))[0] == "tile" and name not in SOFT and not (thread and name == THREAD[0])
               for name in names]
        kept = np.where(np.array(fit)[slots], slots, -1).astype(np.int32)
        layer = data.attributes.new("paint", "INT", "FACE")
        layer.data.foreach_set("value", kept)
        data["paints"] = json.dumps(names)
    paint = np.empty(len(data.polygons), np.int32)
    layer.data.foreach_get("value", paint)
    return paint, json.loads(data["paints"])


def gather(things):
    """All wanted faces as one mesh in the aircraft's axes. Its corners know their place in their object's own axes,
    their object and paint, and which corner they came from."""
    points, faces, normals, local, marks, origin, paints, start = [], [], [], [], [], [], [], 0
    for number, thing in enumerate(things):
        data = thing.data
        paint, names = remember(thing)
        spots = np.empty(len(data.vertices) * 3, np.float32)
        data.vertices.foreach_get("co", spots)
        spots = spots.reshape(-1, 3)
        facing = np.empty(len(data.loops) * 3, np.float32)
        data.corner_normals.foreach_get("vector", facing)
        stand = np.array(thing.matrix_world, np.float32)
        points.append(spots @ stand[:3, :3].T + stand[:3, 3])
        facing = facing.reshape(-1, 3) @ stand[:3, :3].T
        for face in data.polygons:
            if paint[face.index] < 0:
                continue
            name = names[paint[face.index]]
            if name not in paints:
                paints.append(name)
            loops = list(face.loop_indices)
            faces.append([start + i for i in face.vertices])
            normals += [facing[i] for i in loops]
            local += [spots[i] for i in face.vertices]
            marks += [(number, paints.index(name), 1.0)] * len(loops)
            origin += [(number, i) for i in loops]
        start += len(spots)
    made = bpy.data.meshes.new("touched")
    made.from_pydata(np.concatenate(points), [], faces)
    made.shade_smooth()
    made.normals_split_custom_set([tuple(map(float, one)) for one in normals])
    for name, rows in (("local", np.array(local, np.float32) + SHIFT), ("marks", np.array(marks, np.float32))):
        made.attributes.new(name, "FLOAT_VECTOR", "CORNER").data.foreach_set("vector", rows.ravel())
    return made, np.array(origin), paints


def hand_back(things, origin, places):
    """Gives the objects their places on the sheet and its material."""
    for number, thing in enumerate(things):
        data, mine = thing.data, origin[:, 0] == number
        layer = data.uv_layers["UV1"].data
        for loop, place in zip(origin[mine, 1], places[mine]):
            layer[int(loop)].uv = place
        names = [slot.name if slot else "" for slot in data.materials]
        if NAME not in names:
            data.materials.append(kit.material(NAME))
            names.append(NAME)
        for face, paint in zip(data.polygons, remember(thing)[0]):
            if paint >= 0:
                face.material_index = names.index(NAME)
