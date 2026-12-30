"""Things for the crew at hand: oxygen masks, headsets, hand microphones, cup holders.

The masks lie beside the seats, in front of the stowage (plan in the operating manual, 02-03-00). Headset and
microphone have the common shape; their places are estimates."""
import math

from mathutils import Vector

from blender.cockpit import fit, oxygen, soft
from blender.cockpit.places import AFT_TOP, SIDES, STEP_Y, console_top
from blender.cockpit.shapes import Solid, place

MASK_Y = -2.350
CURL = 9               # points in a turn of a curled cable


def headset_shape():
    """Both ear shells and their pads. Local axes: x from ear to ear, z up, the band above."""
    whole = None
    for side in (-1, 1):
        shell = soft.pill((0.030, 0.066, 0.086), (side * 0.062, 0, 0), 0.014)
        whole = shell if whole is None else soft.join(whole, shell, 0.002)
    return whole


def headset(solid, at):
    """A headset: shells, soft cushions, a padded band with wire yokes, a microphone on its boom."""
    shape = headset_shape()
    points, faces = soft.skin(shape, (-0.09, -0.045, -0.055), (0.09, 0.045, 0.055), 0.0070, shape)
    solid.add(points, faces, "PLASTIC_BLACK", at, normals=soft.facing(shape, points))
    for side in (-1, 1):
        solid.lathe([(0.018, 0.002), (0.0215, 0), (0.027, -0.0008), (0.0325, 0.0012), (0.0355, 0.0055),
                     (0.0358, 0.0100), (0.0340, 0.0145), (0.0300, 0.0168), (0.022, 0.017)], "RUBBER",
                    at @ place((side * 0.049, 0, 0), y=-90 * side), 36)
        solid.lathe([(0.012, 0), (0.012, 0.003), (0.009, 0.004), (0, 0.004)], "PLASTIC_GREY",
                    at @ place((side * 0.077, 0, 0.004), y=90 * side), 24)
        yoke = soft.smooth_path([(side * 0.070, 0.028, 0.006), (side * 0.071, 0.024, 0.045), (side * 0.069, 0, 0.066),
                                 (side * 0.071, -0.024, 0.045), (side * 0.070, -0.028, 0.006)], 6)
        solid.tube([at @ Vector(p) for p in yoke], [0.0018] * len(yoke), "STEEL", sides=8)
    arch = [(0.071 * math.cos(a), 0, 0.066 + 0.050 * math.sin(a)) for a in (math.pi * i / 28 for i in range(29))]
    solid.tube([at @ Vector(p) for p in arch], [(0.0035, 0.010)] * 29, "PLASTIC_BLACK", sides=10)
    solid.tube([at @ Vector(p) for p in arch[6:23]],
               [(0.0045, 0.011), (0.0070, 0.0140)] + [(0.0082, 0.0150)] * 13 + [(0.0070, 0.0140), (0.0045, 0.011)],
               "RUBBER", sides=14)
    boom = [(-0.080, 0.010, -0.006), (-0.082, 0.045, -0.020), (-0.070, 0.085, -0.040), (-0.045, 0.108, -0.050)]
    solid.tube([at @ Vector(p) for p in soft.smooth_path(boom, 4)], [0.0022] * 13, "PLASTIC_BLACK", sides=6)
    solid.lathe([(0, -0.012), (0.007, -0.010), (0.0085, 0), (0.007, 0.010), (0, 0.012)], "RUBBER",
                at @ place((-0.038, 0.111, -0.052), y=70), 10)


def coil(start, end, turns, radius, sag):
    """A curled cable that hangs between two places."""
    start, end = Vector(start), Vector(end)
    path = []
    for i in range(turns * CURL + 1):
        share, a = i / (turns * CURL), math.tau * i / CURL
        middle = start.lerp(end, share) - Vector((0, 0, sag * 4 * share * (1 - share)))
        ease = min(1.0, share * 8, (1 - share) * 8)
        path.append(middle + Vector((radius * ease * math.cos(a), radius * ease * math.sin(a), 0)))
    return path


def hand_microphone(solid, side):
    """A black hand microphone on its clip on the side wall, with a curled cable to a socket."""
    at = fit.on_wall(-2.315, -0.150, side, 0.004)
    solid.box((0.030, 0.040, 0.006), "STEEL", at, 0.002, 1)
    rings = []
    for z, wide, deep in ((-0.045, 0.030, 0.018), (-0.040, 0.040, 0.026), (0.000, 0.046, 0.030), (0.030, 0.056, 0.034),
                          (0.040, 0.050, 0.028)):
        rings.append([(wide / 2 * x, z, 0.024 + deep / 2 * y) for x, y in (
            (1, -0.5), (1, 0.5), (0.7, 1), (-0.7, 1), (-1, 0.5), (-1, -0.5), (-0.7, -1), (0.7, -1))][::-1])
    rows = [soft.smooth_path([(*ring[i], 0) for ring in rings], 3)[:, :3] for i in range(8)]    # up along each corner
    across = [soft.smooth_path([(*rows[i % 8][j], 0) for i in range(9)], 3)[:-1, :3] for j in range(len(rows[0]))]
    solid.loft(across, "PLASTIC_BLACK", at)
    for z in (0.012, 0.018, 0.024):
        solid.box((0.030, 0.002, 0.002), "BLACK", at @ place((0, z, 0.0415)), 0)
    solid.box((0.007, 0.030, 0.012), "PLASTIC_GREY", at @ place((side * 0.026, -0.002, 0.026)), 0.002, 1)
    start = at @ Vector((0, -0.045, 0.024))
    socket = fit.on_wall(-2.440, -0.265, side, 0.0)
    solid.lathe([(0.012, 0), (0.012, 0.006), (0.008, 0.008), (0.006, 0.022), (0, 0.022)], "STEEL", socket, 14)
    cable = coil(start, socket @ Vector((0, 0, 0.022)), 13, 0.0065, 0.030)
    solid.tube(cable, [0.0019] * len(cable), "BLACK", sides=6)


def cup_holder(solid, side):
    """A ring let into the lower rear part of the console, with a rubber floor."""
    at = place((side * 0.870, STEP_Y - 0.090, AFT_TOP))
    solid.lathe([(0.047, 0), (0.047, 0.003), (0.044, 0.005), (0.039, 0.005), (0.037, 0.001)], "STEEL", at, 26)
    solid.lathe([(0.037, 0.0012), (0, 0.0012)], "BLACK", at, 26)


def build(into):
    """Both pilots' things."""
    for side in SIDES:
        tag, solid = "L" if side < 0 else "R", Solid()
        at = place((side * 0.915, MASK_Y, console_top(MASK_Y)), x=-8.0)
        oxygen.console(solid, at, side, into, tag)
        cup_holder(solid, side)
        solid.thing("COCKPIT_CONSOLE_ITEMS_" + tag, into)
        solid = Solid()
        hang = fit.on_wall(-2.462, -0.020, side, 0.0).translation
        headset(solid, place(hang + Vector((-side * 0.048, 0, -0.098)), x=0, y=side * 5, z=90 if side < 0 else -90))
        solid.thing("COCKPIT_HEADSET_" + tag, into)
        solid = Solid()
        hand_microphone(solid, side)
        solid.thing("COCKPIT_HAND_MIC_" + tag, into)
