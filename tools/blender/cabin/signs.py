"""Exit signs and the few placards one can read from the doors.

The signs' place in the front, over the service door and over the exit on the left: photos 124 to 127 and
.local/parts/research/photos_inside/cabin.md, where the row plates are as well. The others are estimates."""
from mathutils import Vector

from blender import decals
from blender.cabin import section
from blender.cabin.parts import Parts
from blender.cabin.places import (BEAM, CENTRES_LAST, CENTRES_LEFT, CENTRES_RIGHT, FRONT, LAVATORY, LAVATORY_SIDE,
                                  PLATFORM, SEATS_LAST, SEATS_LEFT, SEATS_RIGHT, WINDBREAK)
from blender.cabin.seat_back import front_of_back

RED, INK = (0.62, 0.015, 0.012), (0.05, 0.05, 0.06)
# Name, middle, size (x, y, z) of the plate and the directions in which it can be read.
SIGNS = (("LEFT", (-0.640, -10.180, 0.400), (0.280, 0.022, 0.090), ((0, 1, 0), (0, -1, 0))),
         ("RIGHT", (0.420, -4.250, 0.436), (0.280, 0.022, 0.090), ((0, 1, 0), (0, -1, 0))))
ROW_PLATE = 0.330  # height of the plates with the rows' numbers
# The lit faces of the two at the entrance, on the beam and in the box over the attendant's seat: entrance.py.
ENTRANCE = (((BEAM + 0.018, -4.020, 0.558), (0.014, 0.300, 0.066)),
            ((-0.455, -FRONT - 0.0475, 0.481), (0.170, 0.005, 0.076)))
SERVICE = (12.555, 0.560)  # the sign on the lining over the service door: metres behind the nose, height


def service():
    """The middle of the sign over the service door, and its axes: outwards, along the cabin, up."""
    spot, out = section.at_angle(SERVICE[0], section.angle_at(*SERVICE, 1))
    up = out.cross(Vector((0, 1, 0)))
    return spot, (out, Vector((0, 1, 0)), up if up.z > 0 else -up)


def exits(into):
    """The words. The plates behind them are lamps: emergency.py."""
    for name, middle, size, ways in SIGNS:
        for number, way in enumerate(ways, 1):
            axis = 0 if way[0] else 1
            spot = [middle[k] + way[k] * (size[k] / 2 + 0.0004) for k in range(3)]
            wide = size[1 - axis] - 0.02
            decals.label("CABIN_EXIT_%s_%d" % (name, number), "EXIT", 0.056, spot, way, (0, 0, 1), None, into,
                         colour=RED, width=min(wide, 0.26))
    spot, (out, _, up) = service()
    decals.label("CABIN_EXIT_SERVICE", "EXIT", 0.056, spot - out * 0.0184, -out, up, None, into, colour=RED, width=0.26)


def placards(into):
    """On the back of every seat that has one behind it, on the lavatory and in the baggage compartment."""
    slant = (0.0, -1.0, -0.205)
    for kind, fronts, middles in (("RIGHT", SEATS_RIGHT, CENTRES_RIGHT), ("LEFT", SEATS_LEFT, CENTRES_LEFT),
                                  ("LAST", (SEATS_LAST,), CENTRES_LAST)):
        for row, front in enumerate(fronts, 1):
            for number, x in enumerate(middles, 1):
                z = 0.760
                spot = (x, -front + front_of_back(z) - 0.1105, PLATFORM + z)
                made = decals.label("CABIN_VEST_%s_%d_%d" % (kind, row, number), "LIFE VEST UNDER YOUR SEAT", 0.0075,
                                    spot, slant, (0, 0, 1), None, into, colour=INK, width=0.170)
                made["detail"] = 2
    decals.label("CABIN_LAVATORY_SIGN", "LAVATORY", 0.022, (LAVATORY_SIDE + 0.300, -LAVATORY + 0.0004, 0.590),
                 (0, 1, 0), (0, 0, 1), None, into, colour=INK)
    decals.label("CABIN_WINDBREAK_SIGN", "LIFE VEST UNDER YOUR SEAT", 0.012, (-0.760, -WINDBREAK[1] - 0.0144, 0.200),
                 (0, -1, 0), (0, 0, 1), None, into, colour=RED)


def rows(into):
    """The plates with row and seats on the side walls, under the light strips. On the left the first row is row 2."""
    plates = Parts()
    outline = ((-0.055, 0.0), (-0.040, 0.017), (0.040, 0.017), (0.055, 0.0), (0.040, -0.017), (-0.040, -0.017))
    for side, first, fronts, seats in ((1, 1, SEATS_RIGHT, "D F"), (-1, 2, (*SEATS_LEFT, SEATS_LAST), "A")):
        for row, front in enumerate(fronts, first):
            back = front + 0.30
            spot, out = section.at_angle(back, section.angle_at(back, ROW_PLATE, side))
            up = Vector((0, 0, 1)) - out * out.z
            up.normalize()
            plates.cap([spot + Vector((0, y, 0)) + up * z - out * 0.001 for y, z in outline], -out * 0.004,
                       "TRIM_LIGHT")
            text = "%d  %s" % (row, "A B" if front == SEATS_LAST else seats)
            made = decals.label("CABIN_ROW_%s_%d" % ("RIGHT" if side > 0 else "LEFT", row), text, 0.017,
                                spot - out * 0.0055, -out, up, None, into, colour=INK, width=0.080)
            made["detail"] = 2
    plates.made("CABIN_ROW_PLATES", into, detail=2)


def build(into):
    exits(into)
    rows(into)
    placards(into)
