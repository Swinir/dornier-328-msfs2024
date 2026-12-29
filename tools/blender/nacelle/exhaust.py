"""The nacelle's rear: the exhaust's metal pipe, the barrel round it behind the wing's fairing, and the wall that closes
the fairing ahead of the flap. Photos 001, 006, 090, 101 (closest from behind) and the 2013 drawing."""
import math

import numpy as np

from blender.nacelle import cowl, shape
from blender.nacelle.solid import livery

ROUND = 40
INSET, WALL = 0.010, 0.006                 # the pipe's gap to the skin inside the barrel, its thickness: estimates
OUT_LOW, OUT_TOP = 0.125, 0.110            # how far the pipe stands out: photo 2315835, 0.11 to 0.12
BAND, FLUSH, END = 0.5, 0.002, 0.014       # its first half is a band flush with the skin, then a smaller end: ditto
GAP = 0.004                                # the dark joint between skin and band: estimate
BORE = ((3.30, 0.030), (2.95, 0.060), (2.60, 0.085))   # behind the propeller, how much narrower: estimate
OVER = -0.03                               # the height over which the fairing is closed
SIDE = 2.40                                # the part of the barrel's roof: directions from its top, radians
UNDER = 0.020                              # how far that part reaches under the edge of the skin
WALL_AT = 3.635                            # behind the propeller: clear of the fairing's corner, which swings to 3.675


def barrel(aft, turns, inset=0.0, behind=0.0):
    """Points of the exhaust's barrel at distances behind the propeller, in directions seen from its middle."""
    middle, wide, tall = (shape.curve(shape.BARREL, aft, column) for column in (1, 2, 3))
    return np.stack([(wide - inset) * np.sin(turns), -(aft + behind), middle + (tall - inset) * np.cos(turns)], -1)


def at_cut(turns):
    """How far back the oblique cut is in each direction."""
    aft = np.full(len(turns), 3.7)
    for _ in range(12):
        aft = np.clip(shape.cut(barrel(aft, turns)[:, 2]), 3.4, 4.1)
    return aft


def pipe(solid):
    """The pipe's outside, its rolled edge and its inside, and the dark at its far end."""
    turns = -np.arange(ROUND) * math.tau / ROUND
    aft = at_cut(turns)
    out = OUT_LOW + (OUT_TOP - OUT_LOW) * (1 + np.cos(turns)) / 2
    outside = [barrel(aft - 0.12, turns, INSET), barrel(aft, turns, INSET, GAP),
               barrel(aft, turns, FLUSH + 0.0015, GAP), barrel(aft, turns, FLUSH, GAP + 0.0015),
               barrel(aft, turns, FLUSH, out * BAND - 0.002), barrel(aft, turns, FLUSH + 0.002, out * BAND),
               barrel(aft, turns, END, out * BAND), barrel(aft, turns, END, out - 0.003),
               barrel(aft, turns, END + 0.0015, out)]
    inside = [barrel(aft, turns, END + WALL, out), barrel(aft, turns, END + WALL + 0.002, out - 0.006),
              barrel(aft, turns, END + WALL, -0.02)]
    inside += [barrel(np.full(ROUND, back), turns, INSET + narrow) for back, narrow in BORE]
    rows = solid.loops(outside + inside, cowl.HOT)
    solid.face(rows[-1][::-1], cowl.DARK)


def rear(skin, points):
    """The skin's rear row: numbers and places."""
    numbers = [skin.knot(cowl.LAST, column, -1, 1) for column in range(cowl.AROUND)]
    return numbers, points[numbers]


def round_barrel(aft, turn, start):
    """The livery's way round at a direction of the barrel, counted from its level line, which lies at `start`."""
    turns = np.linspace(0, math.pi, 91)
    ring = barrel(np.full(91, aft), turns)
    run = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(ring, axis=0), axis=1))])
    level = np.interp(-cowl.LEVEL, -ring[:, 2], run)
    return math.copysign(start + np.interp(abs(turn), turns, run) - level, turn)


def roof(solid, side, way):
    """The upper part of the barrel from the grid's end back to the oblique cut, where the grid does not reach."""
    ends = [turn for turn in np.linspace(0, math.pi, 400) if at_cut(np.array([turn]))[0] > shape.REAR]
    limit = min(SIDE, max(ends) + 0.15)
    turns = np.linspace(-limit, limit, 29)
    last = at_cut(turns)
    first = np.minimum(last, shape.REAR) - UNDER
    ring = barrel(np.full(91, shape.REAR), np.linspace(0, math.pi, 91))
    x = np.interp(-cowl.LEVEL, -ring[:, 2], ring[:, 0])
    start = way(shape.REAR, math.atan2(x, cowl.LEVEL - float(shape.middle(shape.REAR))))
    rows, uv = [], []
    for share in (0.0, 0.5, 1.0):
        aft = first + (last - first) * share
        rows.append(solid.add(barrel(aft, turns, 0.0015)))
        shown = np.maximum(aft, np.minimum(last, shape.REAR))    # what lies under the skin needs no place
        uv.append([livery(side, back, round_barrel(back, turn, start)) for back, turn in zip(shown, turns)])
    half = len(turns) // 2
    middle, wide, tall = (float(shape.curve(shape.BARREL, 3.8, column)) for column in (1, 2, 3))
    normals = np.stack([np.sin(turns) / wide, 0 * turns, np.cos(turns) / tall], 1)
    normals /= np.linalg.norm(normals, axis=1)[:, None]
    for one, other, a, b in zip(rows, rows[1:], uv, uv[1:]):
        for i in range(len(turns) - 1):
            j = i + 1
            top = half in (i, j)                         # the livery's seam runs along the top, hidden by the flap
            corners = (one[i], other[i], other[j], one[j])
            solid.normals[len(solid.faces)] = normals[[i, i, j, j]]
            solid.face(corners, cowl.WHITE if top else cowl.PAINT, None if top else (a[i], b[i], b[j], a[j]))
    solid.band(rows[-1], solid.add(barrel(last, turns, 0.0065)), cowl.GREY)


def wall(solid, skin, points):
    """The skin's edge turned in, and the wall across the fairing over the barrel."""
    numbers, places = rear(skin, points)
    inner = places + (np.array([0.0, 0.0, 0.05]) - places) * (0.02, 0, 0.02)
    low = [i for i in range(cowl.AROUND) if places[i][1] > -shape.REAR + 0.001 and places[i][2] <= OVER]
    solid.band([numbers[i] for i in low], solid.add(inner[low]), cowl.GREY)
    high = [i for i in range(cowl.HALF + 1) if places[i][2] > OVER]
    inner[:, 1] = -WALL_AT
    right, left = solid.add(inner[high]), solid.add(inner[[-i for i in high]])
    solid.band(right, left, cowl.GREY)
    solid.band([numbers[i] for i in high], right, cowl.GREY)
    solid.band(left, [numbers[-i] for i in high], cowl.GREY)
