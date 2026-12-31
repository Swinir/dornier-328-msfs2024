"""The rear of the cockpit: the avionics racks left and right of the entrance and the cabin's front wall. Plan: crew
manual (racks 0.45 m deep, entrance 0.66 m wide). The fronts are estimates. The door is in door.py."""
from mathutils import Vector

from blender.cockpit import fit, wall
from blender.cockpit.details import PALE, screw, text
from blender.cockpit.names import BLUE, LINING
from blender.cockpit.places import CEILING_DOOR, DOORWAY, FLOOR, RACK_Y, SIDES, WALL_Y
from blender.cockpit.rings import inset
from blender.cockpit.shapes import Solid, frame, place

FORWARD = Vector((0, 1, 0))


def outline(y, side, low, count=14, inner=DOORWAY):
    """Points of a wall standing across the aircraft, from the doorway out to the lining on one side: pairs of an
    inner and an outer point going up."""
    rows = []
    top = wall.near((side * inner, y, 0.95))[0].z + 0.004
    for i in range(count + 1):
        z = low + (top - low) * i / count
        far = abs(fit.wall_x(y, z, side)) + 0.008
        rows.append((side * inner, side * max(far, inner), z))
    return rows


def across(solid, y, side, low, material, inner=DOORWAY):
    """That wall, facing forward."""
    rows = outline(y, side, low, inner=inner)
    points, faces = [], []
    for a, b, z in rows:
        points += [(a, y, z), ((a + b) / 2, y, z), (b, y, z)]
    for j in range(len(rows) - 1):
        for i in (0, 1):
            face = (3 * j + i, 3 * j + i + 1, 3 * j + i + 4, 3 * j + i + 3)
            faces.append(face[::-1] if side > 0 else face)
    solid.add(points, faces, material)


def racks(solid, side):
    """The rack's front, its side along the entrance with a round corner, and the doors in the front."""
    soft = 0.018
    across(solid, RACK_Y, side, FLOOR, LINING, DOORWAY + soft)
    line = [(DOORWAY + soft, RACK_Y), (DOORWAY + soft * 0.3, RACK_Y - soft * 0.3), (DOORWAY, RACK_Y - soft),
            (DOORWAY, WALL_Y - 0.02)]
    points = [(side * x, y, FLOOR) for x, y in line]
    points += [(side * x, y, wall.near((x, y, 0.95))[0].z + 0.004) for x, y in line]
    faces = [(i, i + 1, i + 5, i + 4) for i in range(3)]
    solid.add(points, faces if side > 0 else [face[::-1] for face in faces], LINING)
    middle = side * 0.625
    # on the right the upper door is narrow: the breaker panel (panels/rear.py) hangs between it and the doorway
    wide_upper, aside = (0.400, 0.045) if side < 0 else (0.160, -0.065)
    for z0, z1, name in ((-0.985, -0.560, BLUE), (-0.540, -0.060, LINING), (-0.040, 0.330, LINING)):
        wide, shift = (0.500, 0.0) if z1 < 0.2 else (wide_upper, -side * aside)
        ring = fit.rounded([(-wide / 2, z0), (wide / 2, z0), (wide / 2, z1), (-wide / 2, z1)], 0.022, 4)
        at = frame((middle + shift, RACK_Y, 0), FORWARD)
        solid.plate(inset(ring, -0.003), 0.002, "BLACK", at @ place((0, 0, 0.0005)))
        solid.plate(ring, 0.006, name, at @ place((0, 0, 0.006)), 0.002, 1)
        for x in (-wide / 2 + 0.03, wide / 2 - 0.03):
            for z in (z0 + 0.03, z1 - 0.03):
                screw(solid, at @ place((x, z, 0.006)), 0.006)
    for i in range(9):      # cooling slots in the lower door
        solid.box((0.300, 0.007, 0.002), "BLACK", place((middle, RACK_Y + 0.0062, -0.900 + 0.020 * i), x=90), 0)


def cabin_wall(solid):
    """The cabin's front wall between the racks: above the doorway, up to the roof, and the metal frame round it."""
    spots = [(DOORWAY + 0.03) * i / 4 for i in range(-4, 5)]
    arch = [(x, wall.near((x, WALL_Y, 0.95))[0].z + 0.006) for x in spots]
    ring = [(-x, z) for x, z in arch] + [(-spots[-1], CEILING_DOOR), (spots[-1], CEILING_DOOR)]
    solid.plate(ring if ring[0][0] > 0 else ring[::-1], 0.03, LINING, frame((0, WALL_Y, 0), FORWARD))
    for x in (-DOORWAY - 0.008, DOORWAY + 0.008):
        solid.box((0.030, 0.040, CEILING_DOOR - FLOOR), "BARE_METAL",
                  place((x, WALL_Y + 0.005, (CEILING_DOOR + FLOOR) / 2)), 0.006, 1)
    solid.box((2 * DOORWAY, 0.040, 0.030), "BARE_METAL", place((0, WALL_Y + 0.005, CEILING_DOOR + 0.015)), 0.006, 1)


def build(into):
    """All of it."""
    solid = Solid()
    for side in SIDES:
        racks(solid, side)
    cabin_wall(solid)
    solid.thing("COCKPIT_BULKHEAD", into)
    for side in SIDES:
        text(into, "RACK_" + ("L" if side < 0 else "R"), "AVIONICS RACK\nNO STOWAGE", 0.010,
             frame((side * 0.625, RACK_Y + 0.0062, -0.600), FORWARD), "plain", PALE)
