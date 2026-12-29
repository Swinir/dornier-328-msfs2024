"""Turns Parts into objects in place on the aircraft, on the left or right side, and gives them their movement."""
import numpy as np

from blender import kit, paint
from blender.gear import finish

FIVES = [percent for percent in range(0, 101, 5)]
HARD = 62                    # degrees: bevels are 45, the sides of a bolt's head 60


def swing_keys(angle_at, on_at=None, side=1, axis=(0, 1, 0), extra=()):
    """Keys every five percent for a part that turns about its pin. `angle_at(share)` is its angle in the plane of
    folding, `on_at(share)` that of the part it hangs on. The main leg's plane is seen from behind on the right side,
    so its angles turn the other way about the forward axis; on the left side they are mirrored."""
    keys = []
    for percent in sorted({*FIVES, *extra}):
        angle = angle_at(percent / 100) - (on_at(percent / 100) if on_at else 0.0)
        keys.append((percent, {"turn": (axis, float(-angle * side if axis[1] else angle))}))
    return keys


def emit(part, side, into):
    """The object of a part and its small details. `side` is 1 for the right side, -1 for the left."""
    flip = np.array([side, 1.0, 1.0])
    hangs = part.on.made if part.on else None
    at = (part.origin - (part.on.origin if part.on else 0)) * flip
    if part.points:
        kept, faces, slots = _light(part)
        points = (np.array(part.points)[kept] - part.origin) * flip
        faces = faces if side > 0 else [face[::-1] for face in faces]
        part.made = kit.mesh(part.name, points, faces, part.materials, into, hangs, at, slots, sharp=180)
        finish.flat_texture(part.made.data)
        if part.livery:
            _livery(part, side, kept)
        finish.shade(part.made.data, 180 if part.detail else HARD)
    else:
        part.made = kit.pivot(part.name, into, hangs, at)
    if part.detail:
        part.made["detail"] = part.detail
    if part.motion:
        kit.moves(part.made, *part.motion)
    for small in part.small:
        if small.points:
            emit(small, side, into)
    return part.made


def _light(part):
    """The part without buried faces: the numbers of its points that stay, its faces and their materials."""
    around = finish.Closed(part.on.points, part.on.faces) if part.detail and part.on.points else None
    seen = finish.visible(part.points, part.faces, around)
    kept, faces = finish.welded(part.points, [part.faces[i] for i in seen], part.walls)
    used, faces = finish.used_only(faces)
    return [kept[i] for i in used], faces, [part.slots[i] for i in seen]


def _livery(part, side, kept):
    """Gives the outer faces of a door their place on the livery sheet, from where they lie when it is closed."""
    data, painted = part.made.data, part.materials.index("PAINT_BODY")
    layer = data.uv_layers["UV1"].data
    for face in data.polygons:
        if face.material_index == painted:
            for corner in face.loop_indices:
                x, y, z = part.livery[kept[data.loops[corner].vertex_index]]
                layer[corner].uv = paint.body((side * x, y, z))
