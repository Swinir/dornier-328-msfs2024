"""A plain light lining inside the cabin and the baggage room, so that one does not look through the body: walls with
holes at the windows and doors, a floor and two bulkheads. The cockpit in front of it is the cockpit's own work."""
import math

from mathutils import Vector

from blender import kit
from blender.body import grid, sheets, surface
from blender.body.windows import DEPTH

FRONT, REAR = 3.45, 15.25  # the cockpit's rear wall and the baggage room's end, estimates
FLOOR = -1.045             # the sill of the entrance door, 1.108 m above the ground (type certificate, drawings)
DIVIDER = 13.62            # between cabin and baggage room, estimate: just ahead of the baggage door


def wall(place):
    """A point of the lining and the direction outwards: it follows the tube, not the fairings lying on it."""
    point, out = sheets.spot(place)
    section = surface.BODY.section(place[0])
    height = point.z - section["widest at"]
    angle = math.atan2(abs(point.x), height)
    far = (surface.BODY.tube(section, angle) - DEPTH) / math.hypot(point.x, height)
    return Vector((point.x * far, point.y, section["widest at"] + height * far)), out


def build(into, cuts):
    """The lining, floor and bulkheads; `cuts` are the outlines of the windows and doors."""
    across = grid.steps([(FRONT, 0.35), (REAR, None)])
    around = [i / 14 for i in range(28)] + [2.0]
    faces = grid.net(across, around, cuts, margin=0.15)
    above = [face for face in faces if max(surface.place(back, surface.signed(v)).z for back, v in face) > FLOOR - 0.1]
    made = [sheets.lay("BODY_CABIN_LINING", above, "TRIM_LIGHT", into, inwards=True, find=wall)]
    points, quads = [], []
    for i, back in enumerate(across):
        half = wall(surface.at_height(back, FLOOR, 1))[0].x
        points += [(-half, -back, FLOOR), (half, -back, FLOOR)]
        if i:
            quads.append((2 * i, 2 * i + 1, 2 * i - 1, 2 * i - 2))
    made.append(kit.mesh("BODY_CABIN_FLOOR", points, quads, "CARPET", into))
    for name, back, ways in (("FRONT", FRONT, (-1,)), ("DIVIDER", DIVIDER, (-1, 1)), ("REAR", REAR, (1,))):
        ring = [wall((back, i / 14))[0] for i in range(28)]
        ring = [Vector((point.x, point.y, max(point.z, FLOOR))) for point in ring]
        corners = [point for i, point in enumerate(ring) if (point - ring[i - 1]).length > 1e-4]
        points, faces = [], []
        for way in ways:  # a wall seen from both sides needs two faces, a few millimetres apart
            first = len(points)
            points += [point + Vector((0, way * 0.01, 0)) for point in corners]
            order = list(range(first, first + len(corners)))
            faces.append(order if way < 0 else order[::-1])
        made.append(kit.mesh("BODY_CABIN_WALL_" + name, points, faces, "TRIM_LIGHT", into))
    return made
