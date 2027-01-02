"""The box inside the body that holds a folded main leg: walls and roof with frames, brackets, pipes and wires.

Only its outer limits are known: the hole in the skin, the folded leg inside, the cabin floor above. The layout of
frames and pipes is a guess after one picture into the bay. Walls are single sheets that face inward.
"""
import numpy as np

from blender.body.surface import BODY
from blender.gear import skin
from blender.gear.openings import ARCH_HALF
from blender.gear.plates import block
from blender.gear.sheets import MARGIN, facing, frame, strips, wall
from blender.gear.sizes import ASSIST_TOP, DOOR_ENDS, JACK_TOP, MAIN_PIVOT, STAY_TOP, TRUNNION, TRUNNION_ENDS, at
from blender.gear.solids import Part, vec

X, Y, Z = np.eye(3)
KEEL = 0.004                 # the inner wall, from the aircraft's middle plane
ROOF = -1.075                # under the cabin floor
TOP = -0.900                 # above the doors' hinges; higher up the fairing leans in to the wing
SHOULDER = [(0.93, ROOF), (1.03, -0.93), (1.06, TOP)]        # up round the cabin to the doors' hinges


def main_well(tag, hole):
    part = Part("GEAR_WELL" + ("_RIGHT" if tag == "_R" else "_LEFT"), at(0.75, sum(DOOR_ENDS) / 2, ROOF)).use("PRIMER")
    stations = np.linspace(DOOR_ENDS[0] + 0.001, DOOR_ENDS[1] - 0.001, 9)
    sections = [_section(hole, float(y)) for y in stations]
    facing(part, strips(sections), (0.75, sum(DOOR_ENDS) / 2, -1.45))
    for y in (stations[0], stations[-1]):
        _end_wall(part, hole, float(y))
    _floor(part, hole)
    into = np.array([X, X * 0.7 - Z * 0.7, -Z, -Z * 0.94 + X * 0.3, X * 0.97 - Z * 0.26])
    for y in (-8.760, -8.960, -9.200, -9.420):
        line = [at(KEEL, y, -1.50), at(KEEL, y, ROOF), at(0.47, y, ROOF), at(*_flat(SHOULDER[0], y)),
                at(*_flat(SHOULDER[1], y))]
        frame(part, line[1:4], into[2:3].repeat(3, 0), 0.022)
        frame(part, line[:2], [X, X], 0.010)
    for x in (0.24, 0.72):
        block(part, at(x, sum(DOOR_ENDS) / 2, ROOF - 0.007), Y, X, 0.96, 0.026, 0.014)
    _main_brackets(part)
    _main_pipes(part.details("PIPES"))
    _inside_skin(part)
    return part


def _inside_skin(part):
    """A well that shows through the skin fails the build: a change of the fairing's shape can leave it behind."""
    for piece in (part, *part.small):
        for across, forward, up in piece.points:
            out = BODY.outside((abs(across), up, -forward))
            if out > 0.01:
                raise ValueError("%s sticks %.0f mm out of the skin, %.2f m behind the nose, %.2f m below the "
                                 "windows" % (piece.name, out * 1000, -forward, -up))


def _flat(corner, y):
    return corner[0], y, corner[1]


def _section(hole, y):
    """The well's walls at one place, from the belly up the inner wall, over the roof and out down to the doors."""
    outer = [skin.place(y, hole.high_run(y) - back) for back in (0.10, 0.05, 0.0)]
    low = skin.belly(KEEL, y) + MARGIN
    line = [at(KEEL, y, low), at(KEEL, y, ROOF), at(0.47, y, ROOF)] + [at(*_flat(corner, y)) for corner in SHOULDER]
    line.append(at(outer[0][0] - 0.14, y, TOP))
    return line + [at(point[0] - inside, y, point[1]) for point, inside in zip(outer, (0.020, 0.014, 0.004))]


def _end_wall(part, hole, y):
    """The wall across the well at an end: from the section's outline down to the skin."""
    runs = np.linspace(hole.high_run(y), skin.at_width(y, KEEL), 26)[1:-1]
    low = [at(point[0], y, point[1]) for point in (skin.place(y, run) for run in runs)]
    low = [point + (at(0.75, y, -1.2) - point) * 0.010 for point in low]
    wall(part, [*_section(hole, y), *low], 1 if y < sum(DOOR_ENDS) / 2 else -1)


def _floor(part, hole):
    """Inside of the skin that stays round the wheel's hole, and a lip down to the hole's edge."""
    edge = [vec(*point) for point in hole.outline()]
    low = [point for point in edge if point[0] < hole.low_width(DOOR_ENDS[0]) + 0.001 and point[2] < -1.6]
    middle = vec(hole.wheel, hole.forward, 0)
    inner, outer, ends = [], [], []
    for point in low:
        way = (point - middle) * (1, 1, 0)
        reach = min([(KEEL - middle[0]) / way[0] if way[0] < 0 else 9e9]
                    + [(end - middle[1]) / way[1] for end in DOOR_ENDS if (end - middle[1]) * way[1] > 0])
        far = middle + way * max(1.0, reach)
        far[0] = min(far[0], hole.low_width(min(DOOR_ENDS, key=lambda y: abs(y - point[1]))))
        # The floor keeps free of the door's straight edge beside the arch.
        beside = 0.014 * float(np.clip((abs(point[1] - hole.forward) / hole.radius - 0.7) / 0.2, 0, 1))
        if outer and (abs(far[0] - KEEL) < 1e-6) != (abs(outer[-1][0] - KEEL) < 1e-6):       # the box's corner
            end = min(DOOR_ENDS, key=lambda y: abs(y - point[1]))
            ends.append([outer[-1], at(KEEL, end, skin.belly(KEEL, end) + MARGIN), None])
        inner.append(point + Z * MARGIN + 0.05 * (far - point) * (1, 1, 0) - X * beside)
        outer.append(at(far[0] - beside, far[1], skin.belly(max(far[0], KEEL), far[1]) + MARGIN))
        if ends and ends[-1][2] is None:
            ends[-1][2] = outer[-1]
    facing(part, strips([inner, outer]) + ends, (0.75, middle[1], -1.2))
    for face in strips([low, inner]):
        straight = max(abs(face[0][1] - hole.forward), abs(face[1][1] - hole.forward)) > ARCH_HALF + 0.002
        facing(part, [face], (3.0, hole.forward, -1.75) if straight else (hole.wheel, hole.forward, -1.75))


def _main_brackets(part):
    """What the leg's trunnion, stay and jacks are held by."""
    part.use("PAINT_GREY")
    for end, away in zip(TRUNNION_ENDS, (1, -1)):
        middle = MAIN_PIVOT[1] + end + away * 0.025
        block(part, at(TRUNNION[0] - 0.022, middle, TRUNNION[2] + 0.095), X, Z, 0.076, 0.290, 0.018, 0.004)
        block(part, at(TRUNNION[0] - 0.110, middle, TRUNNION[2] + 0.220), X, Z, 0.270, 0.040, 0.030, 0.004)
    for pin, gap in ((STAY_TOP, 0.076), (JACK_TOP, 0.060), (ASSIST_TOP, 0.030)):
        for face in (-1, 1):
            block(part, at(pin[0], pin[1] + face * gap, (ROOF + pin[2]) / 2 - 0.012), X, Z, 0.075,
                  ROOF - pin[2] + 0.030, 0.014, 0.003)


def _main_pipes(part):
    """Hydraulic pipes and wires along the roof and the inner wall."""
    for i, x in enumerate((0.300, 0.325, 0.350)):
        part.use("STEEL").pipe([at(x, DOOR_ENDS[0], ROOF - 0.026), at(x, -8.95, ROOF - 0.026),
                                at(x, -9.25, ROOF - 0.026),
                                at(x + 0.05 * i, DOOR_ENDS[1], ROOF - 0.026)], 0.0048, 2, 6)
    part.use("ORANGE").pipe([at(0.60, DOOR_ENDS[0], ROOF - 0.016), at(0.58, -8.90, ROOF - 0.020),
                             at(0.60, -9.20, ROOF - 0.016),
                             at(0.57, DOOR_ENDS[1], ROOF - 0.020)], 0.0085, 3, 6)
    part.use("BLACK").pipe([at(0.985, DOOR_ENDS[0], -0.98), at(0.985, -8.90, -0.99), at(0.985, -9.30, -0.98),
                            at(0.985, DOOR_ENDS[1], -0.99)], 0.0095, 3, 6)
