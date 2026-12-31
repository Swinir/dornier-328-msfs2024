"""The passenger seats: meshes that the rows share: single, pair, the front one of each, and the last pair on the left.

Sizes: cross-section and plan of the support sheet, one seat 0.44 m wide, 0.655 m deep, back 1.10 m above the platform.
Grey leather with sewn seams, a slim back with a round head and a soft cover folded over it: photo of a 328-110 built
in 1999. The bent frame that carries the armrest beside the aisle, the slanted legs, and that only the front seats have
closed sides and a shoulder belt: photos of three others (all in .local/parts/research/photos_inside). The struts to
the wall and the lean of the back are estimates. The front pair has no armrest in the middle, and the tables of the front
seats fold away in their armrests: operating manual 2, 02-04-00 page 1."""
import math

import bpy
from mathutils import Matrix, Vector

from blender import kit
from blender.cabin.parts import Parts, soft
from blender.cabin.places import (ARMS_LAST, ARMS_LEFT, ARMS_RIGHT, CENTRES_LAST, CENTRES_LEFT, CENTRES_RIGHT, PLATFORM,
                                  SEATS_LAST, SEATS_LEFT, SEATS_RIGHT)
from blender.cabin.seat_back import LEAN, back, front_of_back, over, skin

RAIL = 0.055    # from the middle of the armrest beside the aisle to the rail that the inner legs stand on
FRAME, ARM, COVER, STRAP = "PLASTIC_GREY", "PLASTIC_GREY", "LEATHER", "FABRIC"
PAD, SEAM = "PLASTIC_BLACK", "PLASTIC_BLACK"
# Side view of the cushion: metres ahead of the back's foot line, height.
CUSHION = ((-0.460, 0.345), (-0.030, 0.345), (0.000, 0.368), (0.002, 0.410), (-0.020, 0.440), (-0.070, 0.452),
           (-0.200, 0.450), (-0.460, 0.436))


def cushion(parts, x):
    middle = (-0.23, 0.398)
    rings = []
    for across, share in ((-0.222, 0.80), (-0.208, 1.0), (0.208, 1.0), (0.222, 0.80)):
        rings.append([(x + across, y if share == 1 else y * 0.985 - 0.004, middle[1] + (z - middle[1]) * share)
                      for y, z in CUSHION])
    parts.loft(rings, COVER)
    parts.lid((x, -0.245, 0.318), (0.400, 0.400, 0.054), FRAME, (0, 0, 1))


def rear(parts, x):
    """What the passenger behind sees: the table with its latch, the pocket and the cover over the head."""
    axes = Matrix.Rotation(LEAN, 3, "X")

    def at(across, z, off):
        return Vector((x + across, front_of_back(z) - 0.092, z)) + axes @ Vector((0, -off, 0))
    parts.lid(at(0, 0.700, 0.006), (0.350, 0.022, 0.270), ARM, (0, 1, 0), axes)
    arch = [(0.045 * math.cos(math.pi * k / 5), 0.835 + 0.050 * math.sin(math.pi * k / 5)) for k in range(6)]
    parts.cap([at(a, z, 0.0) for a, z in arch], axes @ Vector((0, -0.014, 0)), ARM)
    parts.lid(at(0, 0.838, 0.018), (0.014, 0.008, 0.050), "STEEL", (0, 1, 0), axes)
    parts.lid(at(0, 0.455, 0.014), (0.350, 0.030, 0.190), COVER, (0, 1, 0), axes)
    parts.face([at(a, z, 0.0295) for a, z in ((-0.165, 0.538), (0.165, 0.538), (0.165, 0.543), (-0.165, 0.543))],
               (0, -1, 0), "BLACK")
    ends = ((0.150, 0.962, 0.990), (0.128, 0.938, 0.972), (0.045, 0.928, 0.965))
    columns = [(-across, front, back) for across, front, back in ends] + list(ends[::-1])
    over(parts, x, columns, 0.0045, COVER)
    lines = [[(x + across * grow, skin(across, z, 1) + 0.0055, z - drop) for across, z, _ in columns]
             for grow, drop in ((1.0, 0.0), (1.012, 0.005))]  # its dark edge
    parts.band(*lines, (0, 1, 0), SEAM)


def belt(parts, x):
    """Two straps from the corners over the cushion to the buckle."""
    for way in (-1, 1):
        line = [(way * 0.205, -0.415, 0.462), (way * 0.120, -0.300, 0.458), (way * 0.025, -0.250, 0.460)]
        one = [(x + a, y + 0.022, z) for a, y, z in line]
        other = [(x + a, y - 0.022, z) for a, y, z in line]
        parts.band(one, other, (0, 0, 1), STRAP)
    parts.lid((x, -0.248, 0.462), (0.062, 0.050, 0.014), "STEEL", (0, 0, -1))


def arm(parts, x, aisle, closed):
    """An armrest: a light bar with a dark pad on its front half. Beside the aisle a bent frame carries it, on the
    front seats a closed side with a flat field."""
    if closed:
        for shift, thick, edge, material in ((-0.017, 0.034, 0.0, ARM), (-0.0185, 0.037, 0.050, COVER)):
            field = soft([(-0.525 + edge, 0.255 + edge), (-0.095 - edge, 0.255 + edge), (-0.075 - edge, 0.600 - edge),
                          (-0.525 + edge, 0.600 - edge)], 0.070)
            parts.plate([(x + shift, y, z) for y, z in field], (thick, 0, 0), material)
        # the table stands folded in it: the seam of its lid on both sides and the latch at its front
        for way in (-1, 1):
            seam = [[(x + way * 0.0192, y, z) for y in (-0.500, -0.110)] for z in (0.556, 0.560)]
            parts.band(*seam, (way, 0, 0), SEAM)
        parts.lid((x, -0.525, 0.578), (0.016, 0.006, 0.024), "STEEL", (0, -1, 0))
    elif aisle:
        side = ((-0.030, 0.325), (-0.020, 0.385), (-0.060, 0.395), (-0.375, 0.375), (-0.425, 0.415), (-0.440, 0.574),
                (-0.165, 0.574), (-0.165, 0.604), (-0.490, 0.604), (-0.528, 0.570), (-0.515, 0.385), (-0.465, 0.305),
                (-0.120, 0.285))
        parts.plate([(x - 0.014, y, z) for y, z in side], (0.028, 0, 0), ARM)
    else:
        parts.box((x, -0.345, 0.588), (0.034, 0.370, 0.036), ARM)
    parts.lid((x, -0.405, 0.614), (0.044, 0.190, 0.022), ARM, (0, 0, -1))
    top = [(-0.022, 0.598), (0.022, 0.598), (0.022, 0.620), (0.012, 0.632), (-0.012, 0.632), (-0.022, 0.620)]
    rings = [[(x + a, y, z) for a, z in top] for y in (-0.310, -0.165)]
    rings.append([(x + a * 0.8, -0.142, 0.601 + (z - 0.598) * 0.4) for a, z in top])
    parts.loft(rings, PAD)


def legs(parts, aisle, wall):
    """The frame below: on the rail beside the aisle a steep front leg and a long slanted one, two tubes across, and
    struts to the side wall."""
    way = 1 if wall > aisle else -1
    foot = aisle + way * RAIL
    for line in (((-0.085, 0.020), (-0.140, 0.285)), ((-0.190, 0.285), (-0.505, 0.020))):
        (y0, z0), (y1, z1) = line
        parts.plate([(foot - 0.014, y0 - 0.020, z0), (foot - 0.014, y0 + 0.020, z0), (foot - 0.014, y1 + 0.017, z1),
                     (foot - 0.014, y1 - 0.017, z1)], (0.028, 0, 0), "BARE_METAL")
    for y in (-0.110, -0.400):
        parts.box(((foot + wall) / 2 - way * 0.03, y, 0.268), (abs(wall - foot) - 0.03, 0.030, 0.030), "BARE_METAL")
        parts.box((wall - way * 0.030, y, 0.236), (0.105, 0.024, 0.024), "BARE_METAL",
                  Matrix.Rotation(way * math.radians(36), 3, "Y"))
    parts.box((foot, -0.300, 0.012), (0.036, 0.480, 0.024), "BARE_METAL")


def seat_mesh(name, centres, arms, into, at, front):
    """One group of seats with its origin on the platform under the front edge of the cushions, in the middle plane."""
    parts = Parts()
    for x in centres:
        for piece in (back, cushion, rear, belt):
            piece(parts, x)
    order = sorted(arms, key=abs)
    for x in (order[0], order[-1]) if front else arms:
        arm(parts, x, x == order[0], front)
    if front:  # a shoulder belt hangs over the back beside the aisle
        x = min(centres, key=abs)
        way = -1 if x > 0 else 1
        over(parts, x, sorted((way * across, 0.560, 0.880) for across in (0.128, 0.170)), 0.009, STRAP)
        parts.box((x + way * 0.149, skin(0.149, 0.960, 1) + 0.013, 0.960), (0.050, 0.012, 0.060), "STEEL")
    legs(parts, order[0], order[-1])
    made = parts.made(name, into, sharp=52.0)
    made.location = at
    return made


def build(into):
    """All rows: the front seat of a side has a mesh of its own, the others share the second's."""
    kinds = (("RIGHT", SEATS_RIGHT, CENTRES_RIGHT, ARMS_RIGHT), ("LEFT", SEATS_LEFT, CENTRES_LEFT, ARMS_LEFT),
             ("LAST", (SEATS_LAST,), CENTRES_LAST, ARMS_LAST))
    for kind, fronts, centres, arms in kinds:
        shared = None
        for row, front in enumerate(fronts, 1):
            name, at = "CABIN_SEAT_%s_%d" % (kind, row), (0.0, -front, PLATFORM)
            first = row == 1 and kind != "LAST"
            if first or shared is None:
                made = seat_mesh(name, centres, arms, into, at, first)
                shared = None if first else made
            else:
                kit.put(bpy.data.objects.new(name, shared.data), into, None, at)


def count():
    """How many passengers can sit."""
    return len(SEATS_RIGHT) * len(CENTRES_RIGHT) + len(SEATS_LEFT) * len(CENTRES_LEFT) + len(CENTRES_LAST)
