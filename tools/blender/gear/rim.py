"""The rims: a turned barrel with bead seats and flanges, and a wheel disc with its holes and bolts.

`face` is 1 for a wheel whose outer side looks outboard and -1 for one that looks inboard.
"""
import math

import numpy as np

from blender.gear.sizes import MAIN_RIM, NOSE_RIM
from blender.gear.solids import FULL, Part, vec

AROUND = 12        # points round each hole of a wheel disc


def spoke(middle, radius, turn):
    """A place at a radius round a cross axle, `turn` from the top."""
    return np.asarray(middle, float) + vec(0, radius * math.sin(turn), radius * math.cos(turn))


def disc(part, middle, face, inner, outer, holes, hole, front, back, start=0.0):
    """A wheel disc with holes, all in four-sided faces: `hole` is (radius of the ring of holes, half width, half
    height), `front` and `back` give the disc's two sides at a radius."""
    quarter, half = AROUND // 4, math.pi / holes
    edge = ([(-half + 2 * half * i / quarter, inner) for i in range(quarter)]
            + [(half, inner + (outer - inner) * i / quarter) for i in range(quarter)]
            + [(half - 2 * half * i / quarter, outer) for i in range(quarter)]
            + [(-half, outer - (outer - inner) * i / quarter) for i in range(quarter)])
    border = [(radius * math.sin(turn), radius * math.cos(turn)) for turn, radius in edge]
    turns = [-math.pi * 0.75 + FULL * i / AROUND for i in range(AROUND)]

    def rim(more):
        return [((hole[1] + more) * math.cos(turn), hole[0] + (hole[2] + more) * math.sin(turn)) for turn in turns]

    levels = [(border, front, 0.0), (rim(0.002), front, 0.0), (rim(0.0), front, -0.0015), (rim(0.0), back, 0.0),
              (border, back, 0.0)]
    points, faces, known = [], [], {}

    def number(x, y, side, turn):
        along = side[0](math.hypot(x, y)) + side[1]
        across, up = math.cos(turn) * x + math.sin(turn) * y, math.cos(turn) * y - math.sin(turn) * x
        key = (round(across, 6), round(up, 6), round(along, 6))
        if key not in known:
            known[key] = len(points)
            points.append(np.asarray(middle, float) + vec(face * along, across, up))
        return known[key]

    for one in range(holes):
        turn = start + FULL * one / holes
        rings = [[number(x, y, (side, deeper), turn) for x, y in line] for line, side, deeper in levels]
        for near, far in zip(rings, rings[1:]):
            faces += [(near[i], near[(i + 1) % AROUND], far[(i + 1) % AROUND], far[i]) for i in range(AROUND)]
        first, last = rings[0], rings[-1]
        for begin in (0, 2 * quarter):
            faces += [(first[i], last[i], last[i + 1], first[i + 1]) for i in range(begin, begin + quarter)]
    return part.add(points, faces)


def main_rim(name, middle, face, arm):
    """A main wheel: ten oval holes with ten tie bolts between them, as the side picture of the left wheel shows."""
    part, axis = Part(name, middle, arm).use("PAINT_GREY"), vec(face, 0, 0)
    bead, flange, at = MAIN_RIM["bead"], MAIN_RIM["flange"], MAIN_RIM["flange at"]

    def front(radius):
        return 0.0575 + 0.010 * max(0, (0.075 - radius) / 0.025) ** 2 + 0.0105 * max(0, (radius - 0.108) / 0.0182) ** 2

    disc(part, middle, face, 0.048, 0.1262, 10, (0.0905, 0.0122, 0.0192), front, lambda radius: 0.0415)
    lip = [(0.0805, 0.135), (0.0868, 0.152), (at, flange - 0.0015), (at - 0.0022, flange), (0.0795, 0.144),
           (0.0725, bead + 0.002), (0.050, bead - 0.0015)]
    barrel = [(0.060, 0.121), (0.067, 0.1225), *lip, *[(-along, radius) for along, radius in lip[::-1]],
              (-0.060, 0.119), (0.042, 0.1175)]
    part.turn(middle, axis, barrel, closed=True)
    part.turn(middle, axis, [(-0.052, 0.040), (-0.052, 0.052), (0.066, 0.0535), (0.0685, 0.0515), (0.0685, 0.043)],
              closed=True)
    part.use("BLACK").turn(middle, axis, [(0.055, 0.0432), (0.0845, 0.0432), (0.0905, 0.038), (0.0905, 0.018),
                                          (0.0895, 0)])
    part.turn(middle, axis, [(0.030, 0.062), (0.030, 0.1185), (0.0365, 0.1185), (0.0365, 0.062)], 20, closed=True)
    bolts = part.details("BOLTS").use("STEEL")
    for i in range(10):
        place = spoke(middle, 0.1105, FULL * (i + 0.5) / 10) + axis * (front(0.1105) + 0.0005)
        bolts.bolt(place, axis, 0.0095, 0.0065, stud=0.006)
    for i in range(3):
        bolts.bolt(spoke(middle, 0.0315, FULL * i / 3 + 0.4) + axis * 0.0898, axis, 0.0035)
    valve = spoke(middle, 0.098, FULL * 0.2)
    bolts.use("CADMIUM").bar(valve + axis * 0.034, valve + axis * 0.050, 0.0045)
    bolts.use("LINE_YELLOW").bar(valve + axis * 0.049, valve + axis * 0.062, 0.0060)
    return part


def nose_rim(name, middle, face, piston):
    """A nose wheel: a dished disc with four round holes and a dark ring of bolts, photo 015 and the test rig."""
    part, axis = Part(name, middle, piston).use("PAINT_GREY"), vec(face, 0, 0)
    bead, flange, at = NOSE_RIM["bead"], NOSE_RIM["flange"], NOSE_RIM["flange at"]

    def front(radius):
        return 0.010 + 0.020 * max(0, (0.050 - radius) / 0.020) + 0.018 * max(0, (radius - 0.072) / 0.022) ** 1.5

    disc(part, middle, face, 0.032, 0.093, 4, (0.063, 0.0115, 0.0115), front, lambda radius: front(radius) - 0.011,
         start=math.pi / 4)
    lip = [(0.0585, 0.1005), (0.0650, 0.1205), (at, flange - 0.0012), (at - 0.0020, flange), (0.0590, 0.1125),
           (0.0545, bead + 0.0015), (0.038, bead - 0.001)]
    barrel = [(0.028, 0.0905), (0.0535, 0.0945), *lip, *[(-along, radius) for along, radius in lip[::-1]],
              (-0.046, 0.0905), (-0.010, 0.0895)]
    part.turn(middle, axis, barrel, 28, closed=True)
    part.turn(middle, axis, [(-0.045, 0.026), (-0.045, 0.036), (0.034, 0.037), (0.0415, 0.0335), (0.0415, 0.026)],
              closed=True)
    part.use("BLACK").turn(middle, axis, [(0.044, 0.0890), (0.0525, 0.0900), (0.0615, 0.1020), (0.0620, 0.1115),
                                          (0.0590, 0.1020)], 28, closed=True)
    part.use("STEEL").turn(middle, axis, [(0.030, 0.0262), (0.046, 0.0262), (0.048, 0.018), (0.0645, 0.015),
                                          (0.066, 0.007), (0.058, 0.006), (0.058, 0)])
    bolts = part.details("BOLTS").use("STEEL")
    for i in range(8):
        bolts.bolt(spoke(middle, 0.0972, FULL * (i + 0.5) / 8) + axis * 0.0592, axis, 0.0045, stud=0.004)
    return part
