"""What shows through the spinner's holes and round its rear edge: the screws, the blades' cuffs and the hub.

All sizes but the places of the screws are estimates: no photo shows a propeller without its spinner."""
import math

import numpy as np

from blender.propeller import spinner
from blender.propeller.blade import BLADES

SCREWS = (-17.2, -7.2, 7.2, 17.2)  # degrees from the middle between two blades: photos 001 and 009, 24 in all
SCREW_AT = spinner.PROFILE[0][0] + 0.029  # ahead of the blades: photo 001
HEAD, HIGH = 0.0058, 0.0022
CUFF = ((0.150, 0.066), (0.196, 0.070), (0.202, 0.064), (0.202, 0.040))      # distance from the shaft, radius
CORE = ((-0.148, 0.265), (-0.140, 0.160), (0.105, 0.150), (0.150, 0.070), (0.330, 0.0))  # ahead of the blades, radius


def turned(profile, around, place):
    """Points and faces of a shape turned round an axis; `place` puts (along, a, b) in the propeller's axes. A radius of
    0 closes it. Corners' texture places: (share of the way round, share of the way along)."""
    points, faces, places, rows = [], [], [], []
    for number, (along, far) in enumerate(profile):
        row = []
        for k in range(around if far else 1):
            turn = math.tau * k / around
            row.append(len(points))
            points.append(place(along, far * math.sin(turn), far * math.cos(turn)))
        rows.append((row if far else row * around, number / (len(profile) - 1)))
    for (one, low), (other, high) in zip(rows, rows[1:]):
        for k in range(around):
            after, here, there = (k + 1) % around, k / around, (k + 1) / around
            face = (one[k], one[after], other[after], other[k])
            place_of = ((here, low), (there, low), (there, high), (here, high))
            keep = [i for i in range(4) if face[i] not in face[:i]]
            faces.append(tuple(face[i] for i in keep))
            places.append([place_of[i] for i in keep])
    return points, faces, places


def screws():
    """The 24 heads round the spinner's rear edge, one after the other."""
    far, ahead = spinner.radius(SCREW_AT), spinner.radius(SCREW_AT + 0.004)
    slope = math.atan2(ahead - far, 0.004)
    for sector in range(BLADES):
        for off in SCREWS:
            turn = math.radians((sector + 0.5) * 360 / BLADES + off)
            out = np.array([math.sin(turn) * math.cos(slope), -math.sin(slope), math.cos(turn) * math.cos(slope)])
            side = np.array([math.cos(turn), 0.0, -math.sin(turn)])
            third = np.cross(side, out)
            foot = np.array([far * math.sin(turn), SCREW_AT, far * math.cos(turn)])
            yield turned(((-0.001, HEAD), (HIGH, HEAD * 0.75), (HIGH, 0.0)), 7,
                         lambda along, a, b, *at, foot=foot, out=out, side=side, third=third:
                         foot + out * along + side * a - third * b)


def cuffs():
    """The ring round each blade's root, just inside the spinner's holes."""
    for blade in range(BLADES):
        turn = math.tau * blade / BLADES
        out, side = np.array([math.sin(turn), 0, math.cos(turn)]), np.array([math.cos(turn), 0, -math.sin(turn)])
        yield turned(CUFF, 14, lambda along, a, b, out=out, side=side: out * along + side * a + np.array([0, 1, 0]) * b)


def core():
    """The hub: closes the view through the holes."""
    return turned(CORE, 18, lambda along, a, b: np.array([a, along, b]))
