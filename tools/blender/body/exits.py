"""The two emergency exits beside the front row on the right and the rear rows on the left: hatches without a hinge.

How they open: a training paper on the 328JET and the safety card of a 328-300 say that the handle under the cover over
the window is pulled, the top tips inwards, and the hatch is taken in and thrown out. All distances, angles and where
it ends, flat on the ground beside the body, are estimates."""
import math

from mathutils import Matrix, Vector

from blender import kit
from blender.body import openings, sheets, surface
from blender.body.shapes import Pieces, frame

THICK = 0.055  # as the other doors' edges
# (percent, how far the top is tipped inwards in degrees, how far the lower edge has gone outwards and upwards)
PATH = ((0, 0.0, 0.0, 0.0), (2, 2.4, 0.040, 0.0), (4, 5.0, 0.080, 0.0), (6, 7.0, 0.095, -0.030),
        (8, 10.0, 0.100, -0.052), (11, 16.0, 0.110, -0.060), (14, 23.0, 0.135, -0.055), (18, 31.0, 0.180, -0.035),
        (23, 40.0, 0.250, 0.0), (28, 48.0, 0.340, 0.030), (33, 56.0, 0.450, 0.050), (38, 64.0, 0.580, 0.060),
        (44, 72.0, 0.740, 0.065), (50, 80.0, 0.920, 0.070), (56, 86.0, 1.120, 0.050))
GROUND = -2.153  # height of the ground: the entrance's sill is 1.108 m above it (type certificate)
LOW = 0.245     # how far the hatch, lying flat, reaches below its lower edge: its bow and its thickness


def middle(name):
    """Where the hatch's origin lies on the aircraft."""
    side, front, rear, top, bottom, _ = openings.DOORS[name]
    return surface.place(*surface.at_height((front + rear) / 2, (top + bottom) / 2, side))


def keys(name):
    """The hatch turns about its lower edge as it tips in, slides out over the sill and falls flat to the ground."""
    side, front, rear, _, bottom, _ = openings.DOORS[name]
    edge = surface.place(*surface.at_height((front + rear) / 2, bottom, side)) - middle(name)
    made = []

    def add(at, degrees, outwards, upwards):
        turned = Matrix.Rotation(math.radians(-side * degrees), 3, "Y") @ edge
        slide = edge + Vector((side * outwards, 0.0, upwards)) - turned
        made.append((at, {"slide": tuple(slide), "turn": ((0, 1, 0), -side * degrees)}))
    for step in PATH:
        add(*step)
    _, _, start, high = PATH[-1]
    drop = GROUND + LOW - bottom
    for i in range(1, 7):  # it falls: the way grows with the square of the time
        add(56 + 44 * i / 6, 86 + 4 * i / 6, start + 0.25 * i / 6, high + (drop - high) * (i / 6) ** 2)
    return made


def inside(name, into, door):
    """The inner side: the red lever over the window and the grip under it (328JET training paper)."""
    side, front, rear, *_ = openings.DOORS[name]
    centre, works = (front + rear) / 2, Pieces()
    for z, size, material in ((0.262, (0.012, 0.250, 0.085), "PLASTIC_GREY"), (-0.400, (0.012, 0.160, 0.060), "BLACK")):
        foot, out = sheets.spot(sheets.at(centre, z, side), THICK - 0.008)
        works.box(foot, (size[2], size[1], size[0]), material, frame((0, 1, 0), out))
    foot, out = sheets.spot(sheets.at(centre, 0.262, side), THICK + 0.012)
    works.tube([foot + Vector((0, 0.085, 0)), foot - Vector((0, 0.085, 0))], 0.010, "RED", 10)
    foot, out = sheets.spot(sheets.at(centre, -0.378, side), THICK + 0.004)
    works.tube([foot + Vector((0, 0.070, 0)), foot - Vector((0, 0.070, 0))], 0.008, "PLASTIC_GREY", 8)
    works.made("BODY_DOOR_%s_WORKS" % name, into, door, bevel=0.002, detail=1, origin=middle(name))


def moves(name, door):
    kit.moves(door, "DOOR_" + name, keys(name))
