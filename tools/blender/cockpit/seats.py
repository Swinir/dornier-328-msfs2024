"""The two pilot seats: cushions, belts, and the metal round them.

The metal follows the crew manual's seat drawing (base box with a sloping front, knobs, arm rests that fold up) and
photos 031 and 035 (riveted side strips up the back, black pocket behind, VERT handle on the inner side). Sizes are
estimates. Axes as in cushions.py.
"""
import math

import numpy as np
from mathutils import Matrix, Vector

from blender import decals
from blender.cockpit import arm_rests, belts, cushions
from blender.cockpit.cushions import from_back
from blender.cockpit.details import lay
from blender.cockpit.names import LINING
from blender.cockpit.shapes import Solid, frame, place
from blender.cockpit.soft import smooth_path

UPRIGHT = Matrix(((0, 0, 1), (1, 0, 0), (0, 1, 0))).to_4x4()   # a plate drawn in (y, z), facing right


def side_plates(solid, out):
    """The base: two side plates with a sloping front, the box between them, the tray under the cushion."""
    shape = [(-0.13, 0.055), (0.20, 0.055), (0.20, 0.200), (0.245, 0.250), (0.43, 0.390), (0.43, 0.455),
             (0.10, 0.460), (-0.13, 0.460)]
    for x, thick in ((0.200, 0.006), (-0.194, 0.006)):
        solid.plate(shape, thick, LINING, Matrix.Translation((x, 0, 0)) @ UPRIGHT, 0.0015, 1, back=True)
    solid.box((0.386, 0.32, 0.39), "PANEL_DARK", place((0, 0.034, 0.256)), 0.004, 1)
    solid.box((0.386, 0.24, 0.012), "PANEL_DARK", place((0, 0.325, 0.325), x=37), 0.002, 1)
    solid.box((0.430, 0.36, 0.018), "PANEL_DARK", place((0, 0.080, 0.463)), 0.006)
    for side in (-1, 1):
        solid.box((0.130, 0.21, 0.018), "PANEL_DARK", place((side * 0.150, 0.345, 0.463)), 0.006)
    for side in (-1, 1):
        for y in (-0.075, 0.150):
            solid.box((0.062, 0.085, 0.030), "STEEL", place((side * 0.150 - 0.087 * out * y, y, 0.040)), 0.005)
            solid.box((0.030, 0.100, 0.012), "BARE_METAL", place((side * 0.150 - 0.087 * out * y, y, 0.022)), 0.003, 1)


def rails(solid, out):
    """The two floor rails the seat runs on: a channel with a toothed strip. They stand at an angle, so that the seat
    goes back and away from the pedestal at once (operating manual 02-03-00); 5 degrees are an estimate."""
    track = place(z=5.0 * out)
    for side in (-1, 1):
        at = track @ place((side * 0.150, 0, 0))
        solid.box((0.056, 0.92, 0.006), "BARE_METAL", at @ place((0, -0.05, 0.003)), 0.0015, 1)
        for edge in (-0.020, 0.020):
            solid.box((0.007, 0.92, 0.014), "BARE_METAL", at @ place((edge, -0.05, 0.012)), 0.0015, 1)
        for i in range(18):
            solid.lathe([(0.006, 0.0064), (0, 0.0064)], "BLACK", at @ place((0, -0.48 + 0.05 * i, 0)), 7)


def bent(half, front, rear, high, corner):
    """The section of a sheet bent round the seat's back at a height, as places of the seat."""
    turns = [math.pi / 2 * i / 7 for i in range(8)]
    right = [(half, front)] + [(half - corner * (1 - math.cos(turn)), rear + corner * (1 - math.sin(turn)))
                               for turn in turns]
    return [from_back(x, out, high) for x, out in right + [(-x, out) for x, out in right[::-1]]]


def soft_end(high, rows, size):
    """How far the sheet has drawn in near its two ends, `size` metres before each: a quarter of a circle."""
    near = min(high - rows[0][0], rows[-1][0] - high)
    return size - math.sqrt(max(0.0, size * size - max(0.0, size - near) ** 2))


def shell(solid):
    """The metal back behind the cushion, with a row of rivets on each edge and a black pocket on its rear."""
    # a little wider than the cushion all the way up, so that cloth and metal meet in the shell's own straight edge
    rows = [(high, half + 0.007, 0.0) for high, half, _ in cushions.BACK if high < 0.6] + [(0.618, 0.153, 0.0)]
    rows = smooth_path(rows, 7).tolist()
    ends = [0.618 - 0.016 * share for share in (0.0, 0.03, 0.12, 0.30, 0.55, 1.0)][::-1]
    highs = [row[0] for row in rows if row[0] < ends[0] - 0.004] + ends

    def half(high):
        inset = 0.016 - math.sqrt(max(0.0, 0.016 ** 2 - max(0.0, high - 0.602) ** 2))
        return float(np.interp(high, [row[0] for row in rows], [row[1] for row in rows])) - inset
    drawn = [half(high) - half(0.602) if high > 0.602 else 0.0 for high in highs]
    solid.loft([bent(half(high), -0.034, -0.098 - min(0.0, less), high, 0.020) for high, less in zip(highs, drawn)],
               LINING)
    edge = [from_back(way * half(high), -0.033, high) for way, line in ((-1, highs), (1, highs[::-1])) for high in line]
    solid.tube(edge, [0.0042] * len(edge), "RUBBER", sides=12)
    pocket = smooth_path([(0.08, 0.190, -0.128), (0.18, 0.200, -0.142), (0.32, 0.180, -0.140), (0.45, 0.148, -0.132),
                          (0.56, 0.120, -0.120)], 9).tolist()
    at, wides, rears = np.array(pocket).T
    low, top, turn = at[0], at[-1], [0.014 * (1 - math.cos(math.pi / 2 * i / 8)) for i in range(9)]
    near = [low + far for far in turn]      # the rounded ends have their own rows, close together
    levels = near + [high for high in at if near[-1] + 0.004 < high < top - 0.018] + [low + top - high
                                                                                    for high in near[::-1]]
    solid.loft([bent(np.interp(high, at, wides) - soft_end(high, pocket, 0.014), -0.094,
                     np.interp(high, at, rears) + soft_end(high, pocket, 0.014), high, 0.024) for high in levels],
               "GLARESHIELD")
    dome = [(0.0042, 0), (0.0036, 0.0014), (0, 0.0024)]
    for i in range(21):
        high = 0.025 + i * 0.0287
        for side in (-1, 1):
            solid.lathe(dome, "BARE_METAL", frame(from_back(side * half(high), -0.064, high), (side, 0, 0)), 10,
                        soft=True)


def controls(solid, side):
    """Knobs and levers: two round lumbar knobs and one for the thigh pads on the inner side, the recline lever, and
    the black handle for the height on the inner side (`side` is where the middle of the cockpit is)."""
    knob = [(0.010, 0), (0.010, 0.012), (0.031, 0.013), (0.033, 0.016), (0.033, 0.024), (0.030, 0.027),
            (0.016, 0.027), (0.013, 0.024), (0, 0.024)]
    for way in (-1, 1):
        for y, z, size in ((-0.060, 0.405, 1.0), (-0.075, 0.300, 0.8), (0.235, 0.375, 0.85)):
            if size == 0.85 and way != side:
                continue
            solid.lathe([(r * size, h) for r, h in knob], "PLASTIC_BLACK", place((way * 0.200, y, z), y=90 * way), 18)
        solid.tube([(way * 0.205, 0.06, 0.420), (way * 0.225, 0.07, 0.416), (way * 0.232, 0.13, 0.395)],
                   [0.0045, 0.0045, 0.0045], "STEEL", sides=8)
        solid.lathe([(0, -0.012), (0.010, -0.009), (0.012, 0), (0.010, 0.009), (0, 0.012)], "PLASTIC_BLACK",
                    place((way * 0.232, 0.138, 0.391)), 12)
    solid.box((0.022, 0.050, 0.150), "PLASTIC_BLACK", place((side * 0.222, 0.335, 0.395), x=28), 0.009, 3)
    solid.tube([(side * 0.200, 0.31, 0.345), (side * 0.222, 0.312, 0.352)], [0.010, 0.010], "STEEL", sides=10)


def build(into, side, at):
    """A whole seat. `side` is -1 for the captain and 1 for the first officer, `at` the floor under y = 0."""
    name = "COCKPIT_SEAT_%s" % ("L" if side < 0 else "R")
    metal = Solid()
    side_plates(metal, side)
    rails(metal, side)
    shell(metal)
    controls(metal, -side)
    made = metal.thing(name, into, None, at)
    seat, back = cushions.build(name, into, made)
    for way in (-1, 1):
        arm_rests.build(name, way, into, made)
    belts.harness(name, seat, back, into, made)
    tree, cloth = belts.tree_of(back), Solid()
    corners = [Vector(from_back(-side * half, out, high)) for half, out, high in (
        (0.220, 0.012, 0.34), (0.220, -0.030, 0.34), (0.170, -0.030, 0.55), (0.170, 0.012, 0.55))]
    belts.patch(cloth, tree, corners if side > 0 else corners[::-1], "PLASTIC_WHITE")
    sewn = cloth.thing(name + "_PATCH", into, made)
    middle = sum(corners, Vector()) / 4
    facing = (corners[1] - corners[0]).cross(corners[3] - corners[0]) * side
    words = decals.label(name + "_PLACARD", "FLOTATION CUSHION\nPULL TO REMOVE", 0.0100, Vector(at) + middle, facing,
                         corners[0] - corners[1], None, into, "DECAL_COCKPIT", (0.7, 0.03, 0.05), parent=made)
    lay(words, sewn)
    decals.label(name + "_VERT", "VERT.", 0.011, Vector(at) + Vector((-side * 0.2335, 0.335, 0.405)), (-side, 0, 0),
                 (0, 0.88, -0.47), None, into, "DECAL_COCKPIT", (0.82, 0.81, 0.76), parent=made)
    return made
