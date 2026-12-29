"""The rear of the cockpit: the avionics racks left and right of the entrance, the cabin's front wall with the sliding
door, and a short dark stretch behind it. Plan: crew manual (racks 0.45 m deep, entrance 0.66 m wide, sliding door with
a pressure flap). Fronts and door furniture are estimates."""
from mathutils import Vector

from blender import kit
from blender.cockpit import fit, wall
from blender.cockpit.details import DARK, PALE, screw, text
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
    for z0, z1, name in ((-0.985, -0.560, BLUE), (-0.540, -0.060, LINING), (-0.040, 0.330, LINING)):
        wide = 0.500 if z1 < 0.2 else 0.400
        shift = 0.0 if z1 < 0.2 else -side * 0.045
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
    solid.box((2 * DOORWAY, 0.040, 0.030), "BARE_METAL", place((0, WALL_Y + 0.005, CEILING_DOOR)), 0.006, 1)


def leaf(solid, wide):
    """One of the door's two plates, round its middle, and its face as a matrix."""
    high = CEILING_DOOR - FLOOR
    solid.box((wide, 0.018, high), LINING, place((0, 0, FLOOR + high / 2 + 0.004)), 0.003, 1)
    return frame((0, 0.009, 0), FORWARD)


def door(into):
    """The sliding door, shut. The body is too narrow up there for a single leaf 0.66 m wide to slide aside, so it
    is made of two that slide behind the right rack together: an estimate."""
    solid = Solid()
    face = leaf(solid, 0.350)
    flap = fit.rounded([(-0.125, -0.900), (0.125, -0.900), (0.125, -0.560), (-0.125, -0.560)], 0.02, 4)
    solid.plate(inset(flap, -0.004), 0.002, "BLACK", face @ place((0, 0, 0.0005)))
    solid.plate(flap, 0.004, LINING, face @ place((0, 0, 0.004)), 0.0015, 1)
    for i in range(10):
        solid.box((0.200, 0.010, 0.003), "PANEL_DARK", face @ place((0, -0.845 + 0.024 * i, 0.004), x=20), 0.001, 1)
    made = solid.thing("COCKPIT_DOOR_RIGHT", into, None, (0.172, WALL_Y - 0.072, 0))
    kit.moves(made, "DOOR_COCKPIT", [(0, {}), (100, {"slide": (0.350, 0, 0)})])
    solid = Solid()
    face = leaf(solid, 0.360)
    grip = face @ place((-0.105, -0.060, 0))
    solid.box((0.050, 0.150, 0.004), "BARE_METAL", grip @ place((0, 0, 0.002)), 0.0015, 1)
    solid.box((0.030, 0.095, 0.002), "BLACK", grip @ place((0, 0, 0.004)), 0.0005, 1)
    bow = ((0, 0.052, 0.002), (0, 0.048, 0.011), (0, -0.048, 0.011), (0, -0.052, 0.002))
    solid.tube([grip @ Vector(p) for p in bow], [0.0045] * 4, "CHROME", sides=10)
    solid.lathe([(0.016, 0), (0.016, 0.004), (0.012, 0.006), (0.006, 0.006), (0.005, 0.002), (0, 0.002)], "STEEL",
                face @ place((0, 0.500, 0)), 18)
    solid.lathe([(0.014, 0), (0.014, 0.010), (0.011, 0.013), (0, 0.013)], "STEEL", face @ place((-0.105, 0.075, 0)), 18)
    spot = (-0.165, WALL_Y - 0.042, 0)
    made = solid.thing("COCKPIT_DOOR_LEFT", into, None, spot)
    kit.moves(made, "DOOR_COCKPIT", [(0, {}), (100, {"slide": (0.687, 0, 0)})])
    text(into, "DOOR", "KEEP CLOSED IN FLIGHT", 0.011, place(spot) @ face @ place((0, 0.300, 0)), "plain", DARK, made)


def dark_stretch(solid):
    """A plain dark box behind the door, open towards the cockpit, as wide as the entrance, and the slot that the
    door slides in."""
    x, y0, y1, z0, z1 = DOORWAY + 0.04, WALL_Y - 0.090, WALL_Y - 0.900, FLOOR - 0.004, CEILING_DOOR + 0.05
    points = [(a, y, z) for y in (y0, y1) for a, z in ((-x, z0), (x, z0), (x, z1), (-x, z1))]
    solid.add(points, [(0, 1, 5, 4)[::-1], (1, 2, 6, 5)[::-1], (2, 3, 7, 6)[::-1], (3, 0, 4, 7)[::-1],
                       (4, 5, 6, 7)[::-1]], "BLACK")
    for z in (z0 - 0.003, z1 + 0.003):
        wide = 2 * wall.half_width(y0, z)
        solid.box((wide, WALL_Y - y0 + 0.020, 0.006), "BLACK", place((0, (WALL_Y + y0) / 2 - 0.012, z)), 0)
    for side in SIDES:
        across(solid, y0, side, FLOOR, "BLACK", x)


def build(into):
    """All of it; the walls of the dark stretch face inwards."""
    solid = Solid()
    for side in SIDES:
        racks(solid, side)
    cabin_wall(solid)
    solid.thing("COCKPIT_BULKHEAD", into)
    door(into)
    behind = Solid()
    dark_stretch(behind)
    behind.thing("COCKPIT_BEHIND_DOOR", into)
    for side in SIDES:
        text(into, "RACK_" + ("L" if side < 0 else "R"), "AVIONICS RACK\nNO STOWAGE", 0.010,
             frame((side * 0.625, RACK_Y + 0.0062, -0.600), FORWARD), "plain", PALE)
