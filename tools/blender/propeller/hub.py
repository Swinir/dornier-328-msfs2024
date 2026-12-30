"""What shows through the spinner's holes and round its rear edge: the screws, the blades' clamp collars, the hub and
the back plate. Photos 6582647, 6582649 and 6582651 show a propeller without its spinner; sizes were read from them
against the blade's root, 0.102 m thick, and are good to about 1 cm."""
import math

import numpy as np

from blender.propeller import spinner
from blender.propeller.blade import BLADES

SCREWS = (-17.2, -7.2, 7.2, 17.2)  # degrees from the middle between two blades: photos 001 and 009, 24 in all
SCREW_AT = spinner.PROFILE[0][0] + 0.029  # ahead of the blades: photo 001
HEAD, HIGH = 0.0058, 0.0026
FLAT = 0.214              # from the shaft to the hub's six flat sides, on which the blades stand
# the round collar at a blade's root: distance from the shaft, radius. A clamp lies round its outer half
COLLAR = ((0.212, 0.0550), (0.2360, 0.0550), (0.2365, 0.0585), (0.2580, 0.0585), (0.2585, 0.0535), (0.2640, 0.0535),
          (0.2650, 0.0480))
# metres ahead of the blades, distance from the shaft to the middle of a side
BLOCK = ((-0.106, 0.190), (-0.088, FLAT), (0.080, FLAT), (0.100, 0.185), (0.112, 0.120), (0.112, 0.0))
CYLINDER = ((0.112, 0.112), (0.190, 0.112), (0.200, 0.080), (0.200, 0.035), (0.330, 0.035), (0.330, 0.0))
# The back plate is a dish. Its rim lies inside the spinner's rear edge, where the 24 screws hold it, so it is 0.584 m
# across. The search for photos read 0.65 m from 6582649, but such a rim would stand out behind the spinner.
PLATE = ((-0.112, 0.0), (-0.112, 0.2780), (-0.117, 0.2850), (-0.149, 0.2865), (-0.149, 0.2918), (-0.112, 0.2925),
         (-0.108, 0.2900), (-0.108, 0.0))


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
            yield turned(((-0.001, HEAD), (HIGH * 0.6, HEAD * 0.85), (HIGH, HEAD * 0.45), (HIGH, 0.0)), 7,
                         lambda along, a, b, *at, foot=foot, out=out, side=side, third=third:
                         foot + out * along + side * a + third * b)


def collars():
    """The clamp collar round each blade's root, just inside the spinner's holes."""
    for blade in range(BLADES):
        turn = math.tau * blade / BLADES
        out, side = np.array([math.sin(turn), 0, math.cos(turn)]), np.array([math.cos(turn), 0, -math.sin(turn)])
        yield turned(COLLAR, 18,
                     lambda along, a, b, out=out, side=side: out * along + side * a - np.array([0, 1, 0]) * b)


def block():
    """The six-sided hub. Its flat sides look at the blades."""
    corner, turn = 1 / math.cos(math.pi / BLADES), math.pi / BLADES
    return turned([(along, far * corner) for along, far in BLOCK], BLADES, lambda along, a, b: np.array(
        [a * math.cos(turn) + b * math.sin(turn), along, b * math.cos(turn) - a * math.sin(turn)]))


def cylinder():
    """The black pitch cylinder ahead of the hub, and the oil tube."""
    return turned(CYLINDER, 18, lambda along, a, b: np.array([a, along, b]))


def lining():
    """The spinner's inside: a dark sheet that faces inwards, or one looks through the far side of the dome."""
    ahead = (0.42, 0.30, 0.18, 0.06, -0.06, spinner.PROFILE[0][0])
    return turned([(forward, spinner.radius(forward) - 2 * spinner.SKIN) for forward in ahead], 18,
                  lambda along, a, b: np.array([a, along, b]))


def plate(around):
    """The black back plate, which closes the spinner from behind."""
    return turned(PLATE, around, lambda along, a, b: np.array([a, along, b]))
