"""The nacelle's front: the round face behind the spinner, the gap under it, and the engine's air inlet with its black
lip and its duct. Photos 001 (closest), 005, 006, 010 and 115."""
import math

import numpy as np

from blender.nacelle import cowl
from blender.nacelle.solid import livery

CHORD = 11                   # steps across, between the two ends of the red line
FACE = 0.163                 # metres behind the propeller: 13 mm behind the spinner's edge
HOLE = 0.284                 # radius of the opening for the shaft
ROUND = ((0.0045, 0.0035), (0.0095, 0.0105))   # the front edge's roundness: forward, inward
WIDTH = 0.265                # half the lip's width: photo 001; 006 asks for 3 cm less and 010 for 4 cm more
SHELF = 0.10                 # how deep one sees into the gap over the inlet
# The lip's section: forward of the skin's edge, inward. Photo 001; the lip measures 0.53 by 0.29 m outside
LIP = ((0.014, 0.0), (0.024, 0.001), (0.036, 0.006), (0.048, 0.016), (0.052, 0.028), (0.048, 0.039), (0.032, 0.046),
       (0.000, 0.048))
DUCT = ((-0.09, 0.046), (-0.22, 0.036), (-0.40, 0.030), (-0.72, 0.030))   # estimate: straight in, a little wider


def edge(skin, points, low):
    """The front row of the skin above or below the red line, from its right end round to its left end."""
    right, left = cowl.SPLIT_LINE
    columns = range(right, left + 1) if low else [*range(right, -1, -1), *range(cowl.AROUND - 1, left - 1, -1)]
    beside = {right: 1 if low else -1, left: -1 if low else 1}
    found = [skin.knot(0, column, 1, beside.get(column, 1)) for column in columns]
    return found, points[found]


def closed(solid, numbers, places):
    """The row closed by a straight line from its last point to its first: numbers and places."""
    one, other = places[-1], places[0]
    chord = [one + (other - one) * i / CHORD for i in range(1, CHORD)]
    return numbers + solid.add(chord), np.array([*places, *chord])


def inward(loop, far):
    """A closed loop drawn in by `far` metres in its own plane."""
    way = (np.roll(loop, -1, 0) - np.roll(loop, 1, 0))[:, [0, 2]]
    way /= np.linalg.norm(way, axis=1)[:, None]
    normal = np.stack([-way[:, 1], np.zeros(len(loop)), way[:, 0]], 1)
    normal *= np.sign((normal * (loop.mean(0) - loop)).sum(1))[:, None]
    return loop + normal * far


def flank(solid, skin, way, side, rows, count, over):
    """Faces between closed rows of points that begin at the skin's front edge. The first `count` points of a row lie on
    the skin's edge and carry the livery on; the rest lies on the straight line and is plain white. `over` says that the
    rows run over the top and not under the belly: the other way round."""
    places = [skin.corners[number][:2] for number in rows[0][0][:count]]
    rounds = [way(aft, turn - math.tau if turn > math.pi else turn) for aft, turn in places]
    gone = 0.0
    for (one, spots), (other, after) in zip(rows, rows[1:]):
        more = gone + float(np.linalg.norm(after - spots, axis=1)[:count].mean())
        uv = [[livery(side, aft - far, at) for (aft, _), at in zip(places, rounds)] for far in (gone, more)]
        if over:
            one, other, uv = other, one, uv[::-1]
        solid.band(other[:count], one[:count], cowl.PAINT, (uv[1], uv[0]))
        solid.band([*other[count - 1:], other[0]], [*one[count - 1:], one[0]], cowl.WHITE)
        gone = more


def nose(solid, skin, points, side, way):
    """The face behind the spinner, the dark gap for the shaft, and the red gap over the inlet."""
    numbers, places = edge(skin, points, False)
    count = len(numbers)
    numbers, ring = closed(solid, numbers, places)
    turns = np.arctan2(ring[:, 0], ring[:, 2])
    hole = np.stack([HOLE * np.sin(turns), np.full(len(ring), -FACE), HOLE * np.cos(turns)], 1)
    loops = [inward(ring, far) + (0, ahead, 0) for ahead, far in ROUND] + [hole]
    rows = [(numbers, ring)] + [(solid.add(loop), loop) for loop in loops]
    flank(solid, skin, way, side, rows, count, True)
    deep = solid.add(hole - (0, 0.030, 0))
    solid.band(rows[-1][0], deep, cowl.DARK, closed=True)
    solid.face(deep[::-1], cowl.DARK)
    line = [*range(count - 1, len(numbers)), 0]
    solid.band(solid.add(ring[line] - (0, SHELF, 0)), [numbers[i] for i in line], cowl.RED)


def oval(loop, inset):
    """The rounded rectangle of the lip, drawn in by `inset`, seen from its middle in the directions of a loop."""
    x, z = loop[:, 0], loop[:, 2]
    top, low, wide = z.max() - 0.010, z.min() + 0.004, WIDTH
    centre, high = (top + low) / 2, (top - low) / 2
    turns = np.arctan2(x / wide, (z - centre) / high)
    turns = turns + 0.16 * np.sin(4 * turns)             # more points at the corners
    a, b = np.sin(turns), np.cos(turns)
    far = (np.abs(a) ** 4 + np.abs(b) ** 4) ** -0.25
    return np.stack([a * far * (wide - inset), loop[:, 1], centre + b * far * (high - inset)], 1)


def inlet(solid, skin, points, side, way):
    """The white edge round the inlet, its lip, and the duct that ends in the dark."""
    numbers, places = edge(skin, points, True)
    count = len(numbers)
    numbers, ring = closed(solid, numbers, places)
    outline = [oval(ring, inset) + (0, ahead, 0) for ahead, inset in LIP]
    flank(solid, skin, way, side, [(numbers, ring), (solid.add(outline[0]), outline[0])], count, False)
    solid.loops(outline[::-1], cowl.BOOT)
    duct = [outline[-1]] + [oval(ring, inset) + (0, ahead, 0) for ahead, inset in DUCT]
    solid.face(solid.loops(duct[::-1], cowl.DARK)[0], cowl.DARK)
