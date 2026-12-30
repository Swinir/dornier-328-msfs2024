"""The baggage door and the service door: how they move, the arm and guide that carry them, and their inner sides.

The 328-100 operating manual (volume 2, 02-02-00, and the baggage door drawn open in 02-01-00, page 10) says: both open
outwards and stay parallel to the body. A training paper on the 328JET adds: the service door is first lifted out of
its frame; both swing back until they lock. Its drawings show the handles, the linings and the latch rollers. Lengths,
angles and the arm's shape are estimates that fit."""
import math

from mathutils import Matrix, Vector

from blender import kit
from blender.body import openings, sheets, surface
from blender.body.shapes import Pieces

DEEP, BEFORE = 0.150, 0.050  # the arm's hinge: metres inside the skin and ahead of the opening's rear edge
OUT, PAST = {"CARGO": 0.18, "SERVICE": 0.20}, 0.03  # open: this far outwards, the front edge this far behind the hole
FREE = 0.12                  # metres outwards at which the door has left its frame
ARM = {"CARGO": (0.36, 0.87), "SERVICE": (0.80, 1.08)}  # the wide arm's edges below the opening's top; the baggage
# door's from the photos named in arms(), the service door's a guess that keeps clear of its inner handle
LIFT = {"CARGO": 0.0, "SERVICE": 0.015}
STEPS = (0, 1, 2, 3, 4, 6, 8, *range(10, 101, 5))
ROLLERS = {"CARGO": 8, "SERVICE": 7}
# Lining boards: corners as (metres behind the nose, height), depth of their face inside the skin.
BOARDS = {
    "CARGO": ((((13.865, 0.480), (14.755, 0.480), (14.755, -0.290), (13.865, -0.290)), 0.064),
              (((13.865, -0.310), (14.755, -0.310), (14.755, -0.905), (13.865, -0.905)), 0.068),
              (((13.960, 0.060), (14.260, 0.060), (14.260, -0.460), (13.960, -0.460)), 0.074)),
    "SERVICE": ((((12.300, 0.310), (12.815, 0.310), (12.815, 0.060), (12.300, 0.060)), 0.064),
                (((12.300, 0.040), (12.815, 0.040), (12.815, -0.440), (12.300, -0.440)), 0.060),
                (((12.490, 0.000), (12.780, 0.000), (12.780, -0.400), (12.490, -0.400)), 0.076),
                (((12.300, -0.460), (12.815, -0.460), (12.815, -0.990), (12.300, -0.990)), 0.068)),
}
# The inner handle: its hinge (metres behind the nose, height), length, degrees it turns to open.
LEVERS = {"CARGO": (14.110, 0.400, 0.17, 0.0), "SERVICE": (12.390, -0.140, 0.19, 115.0)}


def _swing(name):
    """The arm's length, which lies forwards along the closed door, and how far it turns, in degrees."""
    _, front, rear, *_ = openings.DOORS[name]
    back = rear - front + PAST
    long = (back * back + OUT[name] ** 2) / (2 * back)
    return long, 180.0 - math.degrees(math.asin(OUT[name] / long))


def _keys(name, moved):
    """Keys all the way, with more of them at the start, where the door leaves its frame."""
    _, whole = _swing(name)
    return [(at, moved(at, whole * at / 100)) for at in STEPS]


def door_keys(name):
    """The door goes along the frame's walls until it is free, then along the arm's circle, and keeps its direction.
    The play this needs at the arm's end (up to 2 cm) is hidden in the bracket."""
    side, front, rear, top, bottom, _ = openings.DOORS[name]
    long, _ = _swing(name)
    _, facing = surface.onto(surface.place(*surface.at_height((front + rear) / 2, (top + bottom) / 2, side)))
    slant = facing.y / abs(facing.x)  # the body grows thinner towards the tail: the frame's walls lean backwards

    def moved(at, degrees):
        angle = math.radians(degrees)
        out = long * math.sin(angle)
        free = 1.0 if degrees > 90 else min(1.0, max(0.0, (out - FREE) / 0.08))
        up = LIFT[name] * (0.2 * min(1.0, at / 3) + 0.8 * free)
        return {"slide": (side * out, free * long * (math.cos(angle) - 1) + (1 - free) * slant * out, up)}
    return _keys(name, moved)


def _hinge(name, z):
    """Where an arm turns, inside the opening beside its rear edge."""
    side, _, rear, *_ = openings.DOORS[name]
    point = surface.place(*surface.at_height(rear - BEFORE, z, side))
    return point - Vector((side * DEEP, 0.0, 0.0))


def arms(name, into, door, origin):
    """The wide flat arm at middle height and the thin rod at the top, both seen in photos of open baggage doors
    (D-CIRA, D-CDAX). They are cranked round the frame when open; the crank's shape is an estimate."""
    side, _, _, top, _, _ = openings.DOORS[name]
    long, whole = _swing(name)
    closed = Matrix.Rotation(math.radians(side * whole), 3, "Z")
    reach = Vector((side * OUT[name], -math.sqrt(long * long - OUT[name] ** 2), 0.0))
    path = [Vector((0, 0, 0)), Vector((side * 0.155, 0.0, 0)), Vector((side * 0.190, -0.030, 0)),
            Vector((side * 0.200, -0.075, 0)), reach]
    brackets = Pieces()
    for tag, low, high, thick in (("ARM", top - ARM[name][1], top - ARM[name][0], 0.014),
                                  ("GUIDE", top - 0.085, top - 0.055, 0.007)):
        foot, up = _hinge(name, (low + high) / 2), Vector((0.0, 0.0, high - low))
        bar, line = Pieces(), [closed @ point for point in path]
        if tag == "ARM":
            ways = [(line[min(i + 1, 4)] - line[max(i - 1, 0)]).normalized() for i in range(5)]
            sides = [Vector((-way.y, way.x, 0.0)) * thick for way in ways]
            outline = [p + s for p, s in zip(line, sides)] + [p - s for p, s in zip(line[::-1], sides[::-1])]
            bar.plate([point - up / 2 for point in outline], up, "PAINT_WHITE")
        else:
            bar.tube(line, thick, "PAINT_WHITE", 8)
        half = (high - low) / 2 + 0.012
        for end, wide in ((line[0], thick * 1.5), (line[-1], thick * 1.3)):
            bar.turned([(0.0, -half), (wide, -half), (wide, half), (0.0, half)], end, (0, 0, 1), "STEEL", 10)
        for z in {low + 0.06, high - 0.06} if tag == "ARM" else {(low + high) / 2}:
            pin = Vector((foot.x, foot.y + long, z))
            wide = abs(surface.place(*surface.at_height(-pin.y, z, side)).x) - 0.060 - abs(pin.x)
            brackets.box(pin + Vector((side * wide / 2, 0.0, 0.0)), (wide, 0.034, 0.080 if tag == "ARM" else 0.024),
                         "PAINT_WHITE")
        made = bar.made("BODY_DOOR_%s_%s" % (name, tag), into, at=foot, origin=(0, 0, 0))
        kit.moves(made, "DOOR_" + name, _keys(name, lambda at, degrees: {"turn": ((0, 0, 1), -side * degrees)}))
    brackets.made("BODY_DOOR_%s_BRACKETS" % name, into, door, origin=origin)


def stops(into):
    """The stop fittings on the front and rear edges of the three large openings, between those of the doors (photos of
    open doors: D-CIRA, D-CDAX; the entrance's in the AAIB's bulletin). None where the wide arm passes."""
    for name, count in (("CARGO", 7), ("SERVICE", 6), ("ENTRANCE", 5)):
        side, front, rear, top, bottom, _ = openings.DOORS[name]
        fittings, margin = Pieces(), 0.13 if name != "ENTRANCE" else 0.16
        pitch = (top - bottom - 2 * margin) / count
        for i in range(count):
            z = bottom + margin + pitch * (i + 0.5)
            if name == "ENTRANCE" and not i:  # clear of the door's lower rollers
                z += 0.035
            for back in (front + 0.012, rear - 0.012):
                if back < rear - 0.1 or not ARM.get(name, (0, 0))[0] - 0.05 < top - z < ARM.get(name, (0, 0))[1] + 0.05:
                    foot, _ = sheets.spot(sheets.at(back, z, side), 0.090)
                    fittings.box(foot, (0.045, 0.030, 0.045), "PAINT_WHITE")
        fittings.made("BODY_DOORFRAME_%s_STOPS" % name, into, detail=1)


def inside(name, into, door, origin):
    """Lining boards, the handle with its recess, and the latch rollers along both edges."""
    side, front, rear, top, bottom, _ = openings.DOORS[name]
    for number, (corners, deep) in enumerate(BOARDS[name], 1):
        outline = sheets.corners(corners, side, 0.030)
        board = "BODY_DOOR_%s_LINING_%d" % (name, number)
        sheets.lay(board, sheets.panel(outline, step=0.15), "TRIM_LIGHT", into, deep, inwards=True, parent=door,
                   origin=origin)
        sheets.rim(board + "_EDGE", outline, [(0.0, 0.042, 90), (0.0, deep - 0.003, 90), (0.003, deep, 160)],
                   "TRIM_LIGHT", into, door, away=True, origin=origin)
    works = Pieces()
    for back in (front + 0.021, rear - 0.021):
        for i in range(ROLLERS[name]):
            z = bottom + 0.13 + (top - bottom - 0.26) * i / (ROLLERS[name] - 1)
            foot, out = sheets.spot(sheets.at(back, z, side), 0.055)
            works.box(foot - out * 0.007, (0.028, 0.032, 0.014), "PAINT_WHITE")
            works.turned([(0.011, 0.0), (0.011, 0.024), (0.0, 0.024)], foot - out * 0.013, -out, "STEEL", 8)
    back, high, long, turn = LEVERS[name]
    foot, out = sheets.spot(sheets.at(back, high, side), 0.064)
    works.turned([(0.0, 0.0), (0.030, 0.0), (0.030, 0.008), (0.0, 0.008)], foot, -out, "PLASTIC_BLACK", 20)
    works.made("BODY_DOOR_%s_WORKS" % name, into, door, origin=origin, detail=1)
    down = (Vector((0, 0, -1)) + out * out.z).normalized()
    lever = Pieces()
    lever.turned([(0.0, 0.0), (0.012, 0.0), (0.012, 0.030), (0.0, 0.030)], foot, -out, "STEEL", 12)
    lever.tube([foot - out * 0.026, foot - out * 0.032 + down * long * 0.5, foot - out * 0.032 + down * long], 0.011,
               "RED", sides=10, flat=0.7)
    made = lever.made("BODY_DOOR_%s_LEVER" % name, into, door, foot - origin, origin=foot)
    if turn:  # it lifts the door out of its frame first
        kit.moves(made, "DOOR_" + name, [(0, {}), (4, {"turn": (tuple(out), -side * turn)}),
                                         (100, {"turn": (tuple(out), -side * turn)})])
