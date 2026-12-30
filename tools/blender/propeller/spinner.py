"""The spinner with its six round holes for the blades, as points and faces.

Axes: x right, y forward, z up, the origin where the blades' axes meet. Measured on photo 001 through its solved
camera: outline within 10 mm, holes within 8 mm.
"""
import math

import numpy as np

from blender.propeller.blade import BLADES, smooth

# metres ahead of the blades' plane, radius
PROFILE = ((-0.150, 0.2960), (-0.110, 0.3010), (-0.060, 0.3030), (0.000, 0.2990), (0.060, 0.2890), (0.120, 0.2730),
           (0.180, 0.2470), (0.240, 0.2180), (0.300, 0.1860), (0.360, 0.1530), (0.420, 0.1190), (0.470, 0.0905),
           (0.510, 0.0670), (0.540, 0.0465), (0.560, 0.0265), (0.569, 0.0))
HOLE, HOLE_AT = 0.094, -0.012   # radius, and its middle ahead of the blades' plane: photo 001
SKIN = 0.004                    # estimate
CAP = 0.472                     # the separate cap on the tip begins here, 0.18 m across: photos 8634856 and c046, 1 cm
JOINT = 0.0012                  # half the joint's width, and its depth: estimate


def radius(forward):
    """The radius at a distance ahead of the blades. The square is interpolated, so that the nose is round."""
    ahead, wide = zip(*PROFILE)
    return math.sqrt(max(0.0, float(smooth(ahead, np.square(wide), forward))))


class Shell:
    """Collects points and faces. A corner is (number of the point, turn round the shaft, metres ahead)."""

    def __init__(self):
        self.points, self.faces, self.places, self.flat, self.known = [], [], [], [], {}

    def point(self, turn, forward, deep=0.0):
        far = radius(forward) - deep
        key = (round((turn % 1.0) * 1e5) % 100000, round(forward, 6), round(far, 6))
        if key not in self.known:
            self.known[key] = len(self.points)
            self.points.append((far * math.sin(math.tau * turn), forward, far * math.cos(math.tau * turn)))
        return self.known[key], turn, forward

    def face(self, *corners):
        self.faces.append(tuple(corner[0] for corner in corners))
        self.places.append([corner[1:] for corner in corners])

    def band(self, one, other):
        for a, b, c, d in zip(one, one[1:], other[1:], other):
            self.face(a, b, c, d)


def square(side, half, low, high):
    """The points round a sector's square, counter-clockwise from its lower left corner; the first comes again last."""
    share = [i / side for i in range(side)]
    return ([(-half + 2 * half * s, low) for s in share] + [(half, low + (high - low) * s) for s in share]
            + [(half - 2 * half * s, high) for s in share] + [(-half, high - (high - low) * s) for s in share]
            + [(-half, low)])


def shell(side, nose_rings, joint):
    """The dome: `side` faces along each side of the square round a hole, `nose_rings` rings ahead of the holes.
    With `joint` a fine groove sets the tip's cap apart."""
    made, half = Shell(), 0.5 / BLADES
    rear, tip = PROFILE[0][0], PROFILE[-1][0]
    low, high = HOLE_AT - HOLE - 0.006, HOLE_AT + 0.128
    rim = square(side, half, low, high)
    for blade in range(BLADES):
        middle, hole, inside = blade / BLADES, [], []
        for i in range(len(rim)):
            turn = math.tau * (i / (len(rim) - 1) - 0.375)
            forward = HOLE_AT + HOLE * math.sin(turn)
            hole.append((math.asin(HOLE * math.cos(turn) / radius(forward)) / math.tau, forward))
        for turn, forward in hole:
            inside.append(made.point(middle + turn, forward, SKIN))
        rows = [[made.point(middle + a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share)
                 for a, b in zip(hole, rim)] for share in (0.0, 0.35, 1.0)]
        made.band(rows[0], inside)
        for one, other in zip(rows, rows[1:]):
            made.band(other, one)
    turns = [(i - side / 2) / (side * BLADES) for i in range(side * BLADES + 1)]
    rings = [rear, low] + [high + (tip - high) * math.sin(math.pi / 2 * i / nose_rings) for i in range(nose_rings)]
    rings = [(forward, 0.0) for forward in rings if abs(forward - CAP) > 0.01 or not joint]
    if joint:
        rings += [(CAP - JOINT, 0.0), (CAP - JOINT / 2, JOINT), (CAP + JOINT / 2, JOINT), (CAP + JOINT, 0.0)]
        rings.sort()
    rows = [[made.point(turn, forward, deep) for turn in turns] for forward, deep in rings]
    for number, (one, other) in enumerate(zip(rows, rows[1:])):
        if number != 1:  # between the second and the third ring lie the squares with the holes
            made.band(one, other)
    top = made.point(0.0, tip)[0]
    for a, b in zip(rows[-1], rows[-1][1:]):
        made.face(a, b, (top, (a[1] + b[1]) / 2, tip))
    behind = [made.point(turn, rear, SKIN) for turn in turns]  # the rear edge; the back plate closes the rest
    made.band(behind, rows[0])
    return made
