"""The box inside the body that holds the folded nose leg. Its limits are the holes in the skin and the cockpit floor;
the layout of its frames, brackets and pipes is a guess. Walls are single sheets that face inward."""
import numpy as np

from blender.gear import skin
from blender.gear.fold_nose import door_pin, place
from blender.gear.nose_doors import FRONT, JACK_TOP, REAR, NoseDoor
from blender.gear.plates import block
from blender.gear.sheets import facing, frame, strips, wall
from blender.gear.sizes import DRAG_TOP, NOSE_DOOR_ENDS, NOSE_DOOR_HALF, NOSE_TRUNNION, at
from blender.gear.solids import Part

X, Y, Z = np.eye(3)
WIDE = 0.440
LOW_ROOF = ((-0.620, -0.985), (-1.050, -0.985), (-1.170, -1.035), (-2.300, -1.035))        # forward, up
# The bulge in the roof: forward, half width left and right, up. Two rows at one place make a step. It clears wheels,
# drag strut, jack (left) and leg by 0.012 or more at every moment.
BULGE = (
    (-0.621, 0.275, 0.275, -0.830), (-0.740, 0.275, 0.275, -0.765), (-0.830, 0.275, 0.275, -0.733),
    (-0.970, 0.275, 0.275, -0.733), (-1.060, 0.275, 0.275, -0.765), (-1.162, 0.275, 0.275, -0.835),
    (-1.162, 0.085, 0.085, -0.970), (-1.285, 0.085, 0.085, -0.970),
    (-1.285, 0.370, 0.370, -0.795), (-1.395, 0.370, 0.370, -0.795),
    (-1.395, 0.312, 0.312, -0.795), (-1.450, 0.282, 0.282, -0.795), (-1.505, 0.250, 0.252, -0.798),
    (-1.560, 0.250, 0.222, -0.808), (-1.680, 0.250, 0.160, -0.850), (-1.800, 0.250, 0.104, -0.850),
    (-1.860, 0.250, 0.086, -0.850), (-1.910, 0.250, 0.075, -0.862), (-1.970, 0.250, 0.075, -0.930),
    (-2.070, 0.250, 0.075, -0.965), (-2.070, 0.250, 0.075, -1.035), (-2.299, 0.250, 0.075, -1.035))
LAMPS = (-1.451, -1.690, 0.275, -0.985)      # a ledge beside the bulge over the lamps: front, rear, half width, up

def low_roof(y):
    return float(np.interp(-y, [-one[0] for one in LOW_ROOF], [one[1] for one in LOW_ROOF]))


def _stations():
    """The bulge's rows, with two more at each end of the lamps' ledge, and the ledge's height at each."""
    rows = [(*row, LAMPS[3] if LAMPS[1] < row[0] < LAMPS[0] else low_roof(row[0])) for row in BULGE]
    for y in LAMPS[:2]:
        i = next(i for i, row in enumerate(rows) if row[0] < y)
        before, after = rows[i - 1], rows[i]
        share = (y - before[0]) / (after[0] - before[0])
        middle = [one + (other - one) * share for one, other in zip(before[:4], after[:4])]
        rows[i:i] = [(*middle, before[4]), (*middle, after[4])]
    return rows


def _line(y, left, right, top, ledge):
    """The well's inside across the aircraft, from the edge of the hole on the right up and over to the left."""
    edge, sides = skin.belly(NOSE_DOOR_HALF, y) + 0.005, []
    for half in (right, left):
        sides.append([(NOSE_DOOR_HALF + 0.003, edge), (NOSE_DOOR_HALF + 0.003, edge + 0.008),
                      (WIDE - 0.006, skin.belly(WIDE, y) + 0.008), (WIDE, edge + 0.085), (WIDE, low_roof(y)),
                      (max(half, LAMPS[2]), low_roof(y)), (max(half, LAMPS[2]), ledge), (half, ledge), (half, top)])
    return [at(x, y, z) for x, z in sides[0]] + [at(-x, y, z) for x, z in sides[1][::-1]]


def nose_well():
    part = Part("GEAR_WELL_NOSE", at(0, -1.45, -0.80)).use("PRIMER")
    lines = [_line(*row) for row in _stations()]
    facing(part, [corners[::-1] for corners in strips(lines)])
    for line, way in ((lines[0], -1), (lines[-1], 1)):
        y = float(line[0][1])
        line = [point for i, point in enumerate(line) if i == 0 or np.linalg.norm(point - line[i - 1]) > 1e-5]
        belly = [at(x, y, skin.belly(abs(x), y) + 0.003) for x in np.linspace(-NOSE_DOOR_HALF, NOSE_DOOR_HALF,
                                                                              13)[1:-1]]
        wall(part, [*line, *belly], way)
    for i in (3, 7, 13, 17, 21, 24):
        for face, corners in ((1, lines[i][3:5]), (-1, lines[i][-4:-6:-1])):
            side = [*corners, corners[1] * (0, 1, 1) + X * face * 0.310]
            frame(part, side, [-X * face, -X * face * 0.7 - Z * 0.7, -Z], 0.018)
    _nose_brackets(part)
    _nose_pipes(part.details("PIPES"))
    return part


def _nose_brackets(part):
    """What the leg's trunnions, the stay and the doors' jacks are held by."""
    part.use("PAINT_GREY")
    hold = {name: NOSE_DOOR_HALF + door_pin()[0] + JACK_TOP[name][0] + 0.022 for name in (FRONT, REAR)}
    pins = [(place(NOSE_TRUNNION), 0.416, WIDE, 0.120), (place(DRAG_TOP), 0.357, 0.370, 0.080),
            (NoseDoor(FRONT, "").top[1:], hold[FRONT], 0.370, 0.040),
            (NoseDoor(REAR, "").top[1:], hold[REAR], WIDE, 0.040)]
    for face in (-1, 1):
        for (y, z), start, stop, size in pins:
            block(part, at(face * (start + stop) / 2, y, z), Y, Z, size, size, stop - start, 0.003)


def _nose_pipes(part):
    """Pipes along the left wall and wires along the right one, under the low roof."""
    rear = NOSE_DOOR_ENDS[2]
    for z in (-1.062, -1.085):
        part.use("STEEL").pipe([at(0.012 - WIDE, y, z) for y in (-1.200, -1.700, rear)], 0.0045, 3, 6)
    part.use("BLACK").pipe([at(WIDE - 0.014, y, z) for y, z in ((-1.200, -1.070), (-1.700, -1.075), (rear, -1.070))],
                           0.0090, 3, 6)
    part.use("ORANGE").pipe([at(0.330, y, -1.045) for y in (-1.450, -1.800, rear)], 0.0060, 3, 6)
