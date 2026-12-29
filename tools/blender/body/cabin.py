"""A plain light shell close behind the skin, round the cabin and the baggage compartment, with holes at the windows and
doors, and a floor under it. The furnished cabin (tools/blender/cabin) stands inside and hides it. The shell closes the
gaps behind the cabin's lining, and one does not look through the body where the cabin is not drawn. It has no walls
across: in front the cockpit's own rear wall stands, at the rear that of the baggage compartment."""
import math

from mathutils import Vector

from blender import kit
from blender.body import grid, openings, sheets, surface
from blender.body.windows import DEPTH

FRONT, REAR = 3.60, 15.98  # just behind the cockpit's rear wall, and just behind the baggage compartment's
FLOOR_END = 15.50          # further back the skin comes up through the floor
FLOOR = -1.060             # between the roof of the wheel wells (-1.075) and the cabin's floor (-1.037)

# Metres that the shell stays clear of the baggage door and the hatches, whose thick edges reach in beyond it.
CLEAR = {"DOOR_CARGO": 0.030, "DOOR_EXIT_LEFT": 0.030, "DOOR_EXIT_RIGHT": 0.030}


def wall(place):
    """A point of the lining and the direction outwards: it follows the tube, not the fairings lying on it."""
    point, out = sheets.spot(place)
    section = surface.BODY.section(place[0])
    height = point.z - section["widest at"]
    angle = math.atan2(abs(point.x), height)
    far = (surface.BODY.tube(section, angle) - DEPTH) / math.hypot(point.x, height)
    return Vector((point.x * far, point.y, section["widest at"] + height * far)), out


def build(into, holes):
    """The shell and its floor; `holes` are the outlines of all openings by name."""
    cuts = [grid.flat(openings.door(name[5:], CLEAR[name])) if name in CLEAR else outline
            for name, outline in holes.items() if name.startswith(("DOOR", "WINDOW"))]
    across = grid.steps([(FRONT, 0.35), (REAR, None)])
    around = [i / 14 for i in range(28)] + [2.0]
    faces = grid.net(across, around, cuts, margin=0.15)
    above = [face for face in faces if max(surface.place(back, surface.signed(v)).z for back, v in face) > FLOOR - 0.1]
    made = [sheets.lay("BODY_CABIN_LINING", above, "TRIM_LIGHT", into, inwards=True, find=wall)]
    points, quads = [], []
    for i, back in enumerate([*(back for back in across if back < FLOOR_END), FLOOR_END]):
        half = wall(surface.at_height(back, FLOOR, 1))[0].x
        points += [(-half, -back, FLOOR), (half, -back, FLOOR)]
        if i:
            quads.append((2 * i, 2 * i + 1, 2 * i - 1, 2 * i - 2))
    made.append(kit.mesh("BODY_CABIN_FLOOR", points, quads, "CARPET", into))
    return made
