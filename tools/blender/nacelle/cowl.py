"""The nacelle's painted skin as a mesh: a grid laid over shape.py, with real gaps between the cowls and real holes.

Rows run round the nacelle, columns along it. Where two cowls meet, the faces on both sides keep GAP / 2 away from the
joint and have corners of their own; walls lead down from there to a dark floor. holes.py cuts openings into the grid.
"""
import math

import numpy as np

from blender.nacelle import shape

GAP, DEEP = 0.004, 0.007               # estimate: photos show a thin dark line
SIDES = (13, 17, 13)                   # columns on each side: top to upper line, to the split line, to the belly
STEPS = (6, 12, 11, 24)                # rows ahead of, between and behind the three joints
START_LOW, RAKE = 0.200, 0.045         # where the skin behind the inlet's lip begins, and how far the lip leans back
RED_LINE = -0.35                       # ahead of the first joint the split line lies higher and is red: photos 001, 005
UPPER_ENDS = 2.15                      # the upper line runs from the second joint to the wing: photo 005
MATERIALS = ["PAINT_WINGS", "BLACK", "RED", "PAINT_GREY", "PAINT_WHITE", "DEICE_BOOT", "EXHAUST"]
PAINT, DARK, RED, GREY, WHITE, BOOT, HOT = range(7)
LEVEL, LEVEL_FROM = -0.38, 2.70    # the level line of the livery sheet: its height, and where it takes over (girth)

HALF = sum(SIDES)
AROUND = 2 * HALF
UPPER_LINE = (SIDES[0], AROUND - SIDES[0])                          # the columns the lines lie on, right and left
SPLIT_LINE = (SIDES[0] + SIDES[1], AROUND - SIDES[0] - SIDES[1])
JOINTS = (STEPS[0], sum(STEPS[:2]), sum(STEPS[:3]))
LAST = sum(STEPS)
UPPER_LAST = JOINTS[1] + round((UPPER_ENDS - shape.RINGS[1]) / (shape.RINGS[2] - shape.RINGS[1]) * STEPS[2])


def directions(aft, split):
    """The directions of all columns at some distances behind the propeller, the split line at the height `split`."""
    held = np.minimum(aft, shape.RINGS[2])
    upper, lower = shape.turn_at(held, np.full(held.shape, shape.UPPER), 1), shape.turn_at(held, split, 1)
    share = np.clip((aft - shape.RINGS[2]) / 0.8, 0, 1)   # behind the last joint they spread over pylon and barrel
    anchors = [np.zeros(aft.shape), upper + (0.95 - upper) * share, lower + (1.75 - lower) * share,
               np.full(aft.shape, math.pi)]
    half = [low + (high - low) * i / count
            for low, high, count in zip(anchors, anchors[1:], SIDES) for i in range(count)]
    return np.stack(half + [anchors[-1]] + [math.tau - turn for turn in half[:0:-1]], -1)


def rows():
    """For the three parts of the nacelle (ahead of, between and behind the joints): the distance behind the propeller
    of every row and column, and the columns' directions."""
    front = np.arange(STEPS[0] + 1) / STEPS[0]
    nominal = shape.FRONT + (shape.RINGS[0] - shape.FRONT) * front
    turns = directions(nominal, np.full(nominal.shape, RED_LINE))
    z = shape.skin(np.full(AROUND, START_LOW), turns[0])[:, 2]
    begin = START_LOW + RAKE * np.clip((RED_LINE - z) / 0.32, 0, 1)
    parts = {"front high": (nominal[:, None] + 0 * turns, turns),
             "front low": (begin + (shape.RINGS[0] - begin) * front[:, None], turns)}
    aft = np.concatenate([np.linspace(one, other, count + 1)[bool(i):] for i, (one, other, count) in
                          enumerate(zip(shape.RINGS, shape.RINGS[1:], STEPS[1:]))])
    turns = directions(aft, np.full(aft.shape, shape.SPLIT))
    parts["middle"] = (aft[:, None] + 0 * turns, turns)
    share = 1 - np.linspace(1, 0, STEPS[3] + 1) ** 1.3     # closer rows where the exhaust's barrel comes out
    turns = directions(shape.RINGS[2] + 1.2 * share, np.full(share.shape, shape.SPLIT))
    aft = np.full(turns.shape, 3.0)
    for _ in range(40):   # the rear edge depends on the height, and the height on how far back it is
        ends = shape.end(aft, turns)
        aft = (aft + shape.RINGS[2] + share[:, None] * (ends - shape.RINGS[2])) / 2
    parts["rear"] = (aft, turns)
    return parts


class Skin:
    """Corners are kept as (aft, direction, depth under the skin) and turned into points all at once at the end."""

    def __init__(self):
        self.parts = rows()
        self.corners, self.known = [], {}
        self.faces, self.slots, self.outer = [], [], []   # outer: the face lies on the nacelle's surface
        self.cells = {(row, column) for row in range(LAST) for column in range(AROUND)}

    def corner(self, aft, turn, deep=0.0):
        self.corners.append((float(aft), float(turn), deep))
        return len(self.corners) - 1

    def face(self, corners, slot=PAINT, outer=False):
        corners = tuple(dict.fromkeys(corners))
        if len(corners) > 2:
            self.faces.append(corners)
            self.slots.append(slot)
            self.outer.append(outer)

    def knot(self, row, column, down, beside, deep=0.0):
        """The grid's corner at a row and a column as one of the faces around it uses it. `down` is 1 for a face behind
        the row and -1 for one ahead of it, `beside` the same for the column."""
        column %= AROUND
        cell = row if down > 0 else row - 1               # the row of faces the asking face lies in
        across = down if row in JOINTS else 0
        along = beside if self.line(column, cell) else 0
        if column in UPPER_LINE and row == UPPER_LAST:    # the upper line ends in a point
            along = deep = 0
        low = SPLIT_LINE[0] < column < SPLIT_LINE[1] or (column == SPLIT_LINE[0] and beside > 0) or (
            column == SPLIT_LINE[1] and beside < 0)
        part, first = (("front low" if low else "front high", 0) if cell < JOINTS[0] else
                       ("middle", JOINTS[0]) if cell < JOINTS[2] else ("rear", JOINTS[2]))
        key = (row, column, across, along, part, deep)
        if key not in self.known:
            aft, turns = self.parts[part]
            turn = turns[row - first][column] + along * GAP / 2 / 0.5
            self.known[key] = self.corner(aft[row - first][column] + across * GAP / 2, turn, deep)
        return self.known[key]

    @staticmethod
    def line(column, cell):
        """Whether a gap runs along a column past a row of faces."""
        return (column in SPLIT_LINE and 0 <= cell < JOINTS[2]) or (
            column in UPPER_LINE and JOINTS[1] <= cell < UPPER_LAST)

    def build(self):
        """All faces of the grid that no hole has taken, and the gaps."""
        for row in range(LAST):
            for column in range(AROUND):
                corners = [(row, column, 1, 1), (row + 1, column, -1, 1), (row + 1, column + 1, -1, -1),
                           (row, column + 1, 1, -1)]
                if (row, column) in self.cells:
                    self.face([self.knot(*corner) for corner in corners], outer=True)
                for side, (one, other) in enumerate(zip(corners, corners[1:] + corners[:1])):
                    gap = self.line(one[1] % AROUND, row) if side % 2 == 0 else one[0] in JOINTS
                    if gap:
                        top, floor = ([self.knot(*corner, deep) for corner in (one, other)] for deep in (0.0, DEEP))
                        self.face((top[1], top[0], floor[0], floor[1]), DARK)
        self.floors()

    def floors(self):
        for joint in JOINTS:
            for column in range(AROUND):
                self.face([self.knot(joint, column, -1, 1, DEEP), self.knot(joint, column, 1, 1, DEEP),
                           self.knot(joint, column + 1, 1, -1, DEEP), self.knot(joint, column + 1, -1, -1, DEEP)], DARK)
                self.face([self.knot(joint, column, *way, DEEP) for way in ((-1, -1), (1, -1), (1, 1), (-1, 1))], DARK)
        for column in UPPER_LINE + SPLIT_LINE:
            for row in range(LAST):
                if self.line(column, row):
                    self.face([self.knot(row, column, 1, -1, DEEP), self.knot(row + 1, column, -1, -1, DEEP),
                               self.knot(row + 1, column, -1, 1, DEEP), self.knot(row, column, 1, 1, DEEP)],
                              RED if row < JOINTS[0] else DARK)

    def solid(self):
        """The points and the directions out of the skin there."""
        aft, turn, deep = np.array(self.corners).T
        out = shape.normal(aft, turn)
        return shape.skin(aft, turn) - out * deep[:, None], out


def girth():
    """How long the way round is from the top to a direction: turns livery metres into places. A function.
    Behind LEVEL_FROM, where the nacelle tapers under the wing, the way is counted from a level line on its side, so
    that a painted line runs straight on the sheet too. The sheet then parts along the top, which the wing hides."""
    aft, turns = np.linspace(shape.FRONT, shape.REAR, 60), np.linspace(0, math.pi, 181)
    points = shape.skin(aft[:, None], turns[None, :])
    steps = np.linalg.norm(np.diff(points, axis=1), axis=-1)
    run = np.concatenate([np.zeros((60, 1)), np.cumsum(steps, 1)], 1)
    level = np.array([np.interp(-LEVEL, -points[row, :, 2], run[row]) for row in range(60)])
    run += np.where(aft > LEVEL_FROM, np.interp(LEVEL_FROM, aft, level) - level, 0)[:, None]

    def way(back, turn):
        """Right of the top line positive, left of it negative; `turn` may be negative too."""
        row = np.clip((back - aft[0]) / (aft[-1] - aft[0]) * 59, 0, 58.999)
        column = np.clip(abs(turn) / math.pi * 180, 0, 179.999)
        r, c = int(row), int(column)
        a, b = row - r, column - c
        length = ((run[r, c] * (1 - b) + run[r, c + 1] * b) * (1 - a)
                  + (run[r + 1, c] * (1 - b) + run[r + 1, c + 1] * b) * a)
        return math.copysign(length, turn)
    return way
