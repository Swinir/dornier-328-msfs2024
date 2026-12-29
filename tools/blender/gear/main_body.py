"""The main leg's casting: a fork at the bottom for the arm, a tube, and a flat Y up to both ends of the trunnion.

Shapes from the pictures of the leg on its test rig and from inside the bay; end caps and clamp from 009 and 010.
"""
import math

import numpy as np

from blender.gear.plates import block, circle, link, plate, rounded
from blender.gear.sizes import (
    ASSIST_LOW, DOOR_ROD, JACK_LOW, MAIN_PIVOT, SHOCK_TOP, STAY_LOW, TRUNNION, TRUNNION_ENDS, at)
from blender.gear.solids import Part, curve, oval, unit, vec

X, Y, Z = np.eye(3)
FORK_HALF, FORK_WALL = 0.118, 0.037        # outside half width, wall
LEAN = (TRUNNION - MAIN_PIVOT)[0]
HIGH = (TRUNNION - MAIN_PIVOT)[2]
UP = unit(vec(LEAN, 0, HIGH - 0.10))       # along the leg as it leans in to the trunnion
OUT = unit(np.cross(Y, UP))


def near(outboard, forward, up):
    return MAIN_PIVOT + at(outboard, forward, up)


def on_leg(forward, up, out=0.0):
    """A place in the leg's leaning middle plane, `out` outboard of it."""
    return near(LEAN * (up - 0.10) / (HIGH - 0.10), forward, up) + OUT * out


def body(tag):
    part = Part("GEAR_MAIN_BODY" + tag, TRUNNION).use("PAINT_GREY")
    bolts = part.details("BOLTS")
    _fork(part)
    _tube(part)
    _trunnion(part)
    _web(part)
    _lugs(part)
    _pivot_pin(part, bolts)
    _clamp(part, bolts)
    return part


def _fork(part):
    """One arch swept from cheek to cheek, with a round boss at each end."""
    middle, rings = FORK_HALF - FORK_WALL / 2, []
    path = [(-middle, -0.004)]
    path += [(-middle * math.cos(turn), 0.034 + 0.078 * math.sin(turn)) for turn in np.linspace(0, math.pi, 9)]
    path.append((middle, -0.004))
    for i, (x, z) in enumerate(path):
        before, after = path[max(i - 1, 0)], path[min(i + 1, len(path) - 1)]
        across = np.cross(Y, unit(vec(after[0] - before[0], 0, after[1] - before[1])))
        crown = math.sin(math.pi * min(max((i - 1) / 8, 0), 1))
        rings.append(oval(near(x, 0.004 * crown, z), across, Y, FORK_WALL / 2 + 0.007 * crown,
                          0.056 + 0.013 * crown, 4, 14))
    part.loft(rings)
    for face in (-1, 1):
        half = FORK_WALL / 2
        part.turn(near(face * middle, 0, 0), X * face, [(-half, 0.0545), (0.003 - half, 0.058), (half - 0.003, 0.058),
                                                         (half, 0.055), (half + 0.0035, 0.0465)])


def _tube(part):
    """From the fork's crown, round, to the trunnion, where it is wide and flat."""
    sizes = ((0.100, 0.050, 0.040, 2.4), (0.114, 0.077, 0.060, 2.7), (0.140, 0.077, 0.066, 2.5),
             (0.175, 0.068, 0.068, 2.2), (0.215, 0.0615, 0.068, 2.0), (0.34, 0.0595, 0.069, 2.0),
             (0.41, 0.0590, 0.078, 2.1), (0.47, 0.0560, 0.092, 2.3), (0.53, 0.0510, 0.115, 2.6),
             (0.59, 0.0440, 0.126, 3.0), (0.635, 0.0380, 0.152, 3.4), (0.668, 0.0330, 0.180, 3.8))
    along = unit(vec(LEAN, -0.085, HIGH - 0.10))
    out = unit(np.cross(Y, along))
    fore = np.cross(along, out)
    part.loft([oval(tube_middle(up), out, fore, a, b, power, 20) for up, a, b, power in sizes])


def tube_middle(up):
    return on_leg(-0.012 - 0.085 * max(0.0, (up - 0.16) / (HIGH - 0.16)), up) + X * 0.004


def _trunnion(part):
    front, rear = (at(TRUNNION[0], MAIN_PIVOT[1] + end, TRUNNION[2]) for end in TRUNNION_ENDS)
    part.bar(front, rear, 0.042, bevel=0.004)
    for end, way in ((front, Y), (rear, -Y)):
        part.use("PAINT_GREY").turn(end - way * 0.085, way, [(0, 0.046), (0.006, 0.052), (0.070, 0.052),
                                                              (0.074, 0.049), (0.085, 0.049)])
        part.use("STEEL").turn(end - way * 0.004, way, [(0, 0.046), (0.004, 0.036), (0.030, 0.034), (0.030, 0.020),
                                                         (0.012, 0.0185), (0.012, 0)])
    part.use("PAINT_GREY")


def _web(part):
    """The two arms of the Y with a thin web between them. Each row: forward, up, half thickness, half width. The front
    arm arches forward close under the trunnion: the stay's knee swings through there."""
    front, rear = TRUNNION_ENDS
    arms = [[(front - 0.075, HIGH - 0.012, 0.018, 0.046), (0.075, HIGH - 0.030, 0.017, 0.042),
             (0.040, HIGH - 0.062, 0.017, 0.038), (0.016, HIGH - 0.140, 0.017, 0.036), (0.014, 0.400, 0.018, 0.034),
             (0.016, 0.225, 0.018, 0.030)],
            [(rear + 0.070, HIGH - 0.012, 0.022, 0.050), (rear + 0.125, HIGH - 0.040, 0.022, 0.046),
             (-0.385, 0.560, 0.020, 0.040), (-0.215, 0.395, 0.019, 0.034), (-0.110, 0.270, 0.021, 0.034),
             (-0.085, 0.225, 0.018, 0.030)]]
    for rows in arms:
        line, rings = [np.array(row) for row in curve(rows, 2)], []
        for i, (forward, up, thick, wide) in enumerate(line):
            before, after = line[max(i - 1, 0)], line[min(i + 1, len(line) - 1)]
            way = unit(on_leg(*after[:2]) - on_leg(*before[:2]))
            rings.append(oval(on_leg(forward, up), np.cross(OUT, way), OUT, thick, wide, 6, 12))
        part.loft(rings)
    edge = [(front - 0.09, HIGH - 0.015), (0.075, HIGH - 0.030), (0.040, HIGH - 0.062), (0.016, HIGH - 0.140),
            (0.016, 0.24),
            (-0.090, 0.24), (-0.150, 0.325), (-0.300, 0.480), (rear + 0.125, HIGH - 0.040), (rear + 0.09, HIGH - 0.01)]
    stretch = np.linalg.norm(on_leg(0, HIGH) - on_leg(0, 0.10)) / (HIGH - 0.10)
    plate(part, [(forward, (up - 0.10) * stretch) for forward, up in edge], [], 0.011, on_leg(0, 0.10), Y, UP, 0.001)


def _lugs(part):
    """The bracket for the shock strut, the boss for the side stay and the ears for both jacks."""
    root, end, rings = on_leg(-0.115, 0.560), SHOCK_TOP + vec(-0.030, 0.045, 0.012), []
    across = unit(np.cross(end - root, Z))
    for share, a, b in ((0, 0.052, 0.060), (0.45, 0.049, 0.048), (0.86, 0.046, 0.036)):
        rings.append(oval(root + (end - root) * share, across, np.cross(across, unit(end - root)), a, b, 3, 16))
    part.loft(rings)
    ear = rounded([(-0.034, 0.006), (-0.030, -0.024), (-0.004, -0.036), (0.026, -0.026), (0.066, -0.032),
                   (0.090, -0.014), (0.080, 0.036), (0.030, 0.036), (-0.018, 0.030)], 0.022)
    for face in (-1, 1):
        plate(part, ear, [circle(0, 0, 0.0135)], 0.017, SHOCK_TOP + X * face * 0.0345, Y, Z, 0.002)
        for rim in (-0.0060, 0.0060):          # a milled groove runs along each ear's upper edge
            block(part, SHOCK_TOP + X * (face * 0.0345 + rim) + vec(0, 0.040, 0.0345), X, Z, 0.0045, 0.006, 0.066,
                  0.0008)
        part.washer(SHOCK_TOP + X * face * 0.0440, X, 0.0128, 0.0255, 0.0060, 14)
    part.use("STEEL").turn(SHOCK_TOP - X * 0.050, X, [(0, 0.0095), (0, 0.0132), (0.100, 0.0132), (0.100, 0.0095)],
                           closed=True)
    boss = at(STAY_LOW[0], MAIN_PIVOT[1], STAY_LOW[2])
    part.use("PAINT_GREY").turn(boss - Y * 0.035, Y, [(0, 0.040), (0.004, 0.044), (0.108, 0.044), (0.1115, 0.041)])
    part.use("STEEL").turn(boss + Y * 0.070, Y, [(0, 0.026), (0.056, 0.026), (0.056, 0.0345), (0.064, 0.0345),
                                                 (0.0665, 0.023), (0.070, 0.0215)])
    block(part, boss + Y * 0.151, X, Z, 0.028, 0.028, 0.034, 0.003)
    for face in (-1, 1):
        root = on_leg(JACK_LOW[1] - MAIN_PIVOT[1] + face * 0.017, 0.455)
        link(part.use("PAINT_GREY"), JACK_LOW + Y * face * 0.017, root, 0.020, 0.030, 0.034, 0.010, Y, 0.009)
        root = on_leg(ASSIST_LOW[1] - MAIN_PIVOT[1] + face * 0.0145, 0.585)
        link(part, ASSIST_LOW + Y * face * 0.0145, root, 0.016, 0.028, 0.030, 0.009, Y, 0.007)
    part.use("STEEL").bar(JACK_LOW - Y * 0.028, JACK_LOW + Y * 0.028, 0.0088)
    part.bar(ASSIST_LOW - Y * 0.024, ASSIST_LOW + Y * 0.024, 0.0068)


def _pivot_pin(part, bolts):
    """The end caps of the arm's pivot, which stand out on both sides on the original gear."""
    for face in (-1, 1):
        part.use("PAINT_GREY").turn(near(face * (FORK_HALF - 0.002), 0, 0), X * face,
                                    [(0, 0.041), (0.041, 0.041), (0.0455, 0.0395), (0.049, 0.0355), (0.049, 0)])
        part.use("STEEL").washer(near(face * (FORK_HALF + 0.012), 0, 0), X, 0.040, 0.044, 0.0055, bevel=0.001)
        for i in range(4):
            turn = math.pi * (i + 0.5) / 2
            bolts.use("STEEL").bolt(near(face * FORK_HALF, 0.051 * math.sin(turn), 0.051 * math.cos(turn)), X * face,
                                    0.0045)
    for x, z in ((-0.080, 0.10), (0.080, 0.10), (-0.05, 0.19)):
        bolts.use("RED").turn(near(x, 0.058, z), Y, [(0, 0.0045), (0.005, 0.004), (0.013, 0.0012)], 6)


def _clamp(part, bolts):
    """The broad band round the tube, seen in 009 and 010, and the ears for the door's rod."""
    middle = tube_middle(0.300)
    fore = np.cross(UP, OUT)
    part.use("PAINT_GREY").loft(
        [oval(middle + UP * high, OUT, fore, 0.0595 + more, 0.068 + more, 2, 24)
         for high, more in ((-0.036, 0), (-0.036, 0.012), (-0.032, 0.015), (0.032, 0.015), (0.036, 0.012), (0.036, 0))],
        closed=True)
    for face in (-1, 1):
        block(part, middle + fore * face * 0.086, OUT, UP, 0.034, 0.054, 0.022)
        for high in (-0.016, 0.016):
            place = middle + fore * face * 0.086 + UP * high
            bolts.use("STEEL").bolt(place + OUT * 0.017, OUT, 0.0065, stud=0.006)
            bolts.bolt(place - OUT * 0.017, -OUT, 0.0065)
    for face in (-1, 1):                # the ears for the door's rod, on the tube's rear side
        root = tube_middle(DOOR_ROD[2] - MAIN_PIVOT[2] - 0.030) - Y * 0.060
        link(part.use("PAINT_GREY"), DOOR_ROD + Y * face * 0.015, root + Y * face * 0.015, 0.012, 0.030, 0.026,
             0.007, Y)
    part.use("STEEL").bar(DOOR_ROD - Y * 0.024, DOOR_ROD + Y * 0.024, 0.005)
