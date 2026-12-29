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
ROOF = ((-0.600, -0.690), (-0.700, -0.650), (-1.500, -0.650), (-1.560, -0.690), (-2.320, -0.690))
WIDE = 0.440


def roof_at(y):
    return float(np.interp(-y, [-one[0] for one in ROOF], [one[1] for one in ROOF]))


def nose_well():
    part = Part("GEAR_WELL_NOSE", at(0, -1.45, -0.80)).use("PRIMER")
    front, _, rear = NOSE_DOOR_ENDS
    stations = [front + 0.001, -0.700, *np.linspace(-0.85, -1.50, 6), -1.560, *np.linspace(-1.70, -2.20, 5),
                rear - 0.001]
    lines = []
    for y in stations:
        roof = roof_at(y)
        low = skin.belly(NOSE_DOOR_HALF, y) + 0.005
        half = [(NOSE_DOOR_HALF + 0.003, low), (NOSE_DOOR_HALF + 0.003, low + 0.008),
                (WIDE - 0.006, skin.belly(WIDE, y) + 0.008), (WIDE, low + 0.085),
                (WIDE, roof - 0.05), (WIDE - 0.05, roof), (0.0, roof)]
        lines.append([at(x, y, z) for x, z in half] + [at(-x, y, z) for x, z in half[-2::-1]])
    facing(part, strips(lines), (0, -1.45, -1.05))
    for line, way in ((lines[0], -1), (lines[-1], 1)):
        y = float(line[0][1])
        belly = [at(x, y, skin.belly(abs(x), y) + 0.003) for x in np.linspace(-NOSE_DOOR_HALF, NOSE_DOOR_HALF,
                                                                              13)[1:-1]]
        wall(part, [*line, *belly], way)
    for i in (2, 4, 6, 8, 10, 12):
        for face in (-1, 1):
            side = lines[i][3:7] if face > 0 else lines[i][-4:-8:-1]
            frame(part, side, [-X * face, -X * face, -X * face * 0.7 - Z * 0.7, -Z], 0.018)
    _nose_brackets(part)
    _nose_pipes(part.details("PIPES"))
    return part


def _nose_brackets(part):
    """What the leg's trunnions, the stay and the doors' jacks are held by."""
    part.use("PAINT_GREY")
    pins = [(place(NOSE_TRUNNION), 0.416, 0.120), (place(DRAG_TOP), 0.382, 0.100)]
    for name in (FRONT, REAR):
        y, z = NoseDoor(name, "").top[1:]
        pins.append(((y, z), NOSE_DOOR_HALF + door_pin()[0] + JACK_TOP[0] + 0.022, 0.060))
    for face in (-1, 1):
        for (y, z), start, size in pins:
            block(part, at(face * (start + WIDE) / 2, y, z), Y, Z, size, size, WIDE - start, 0.003)


def _nose_pipes(part):
    """Pipes along the left wall and wires along the right one."""
    front, _, rear = NOSE_DOOR_ENDS
    for i, z in enumerate((-0.80, -0.825)):
        part.use("STEEL").pipe([at(0.012 - WIDE, front, z), at(0.012 - WIDE, -1.10, z - 0.02 * i),
                                at(0.012 - WIDE, -1.70, z), at(0.012 - WIDE, rear, z)], 0.0045, 3, 6)
    part.use("BLACK").pipe([at(WIDE - 0.014, front, -0.80), at(WIDE - 0.014, -1.05, -0.81),
                            at(WIDE - 0.014, -1.80, -0.79),
                            at(WIDE - 0.014, rear, -0.80)], 0.0090, 3, 6)
    part.use("ORANGE").pipe([at(0.20, front, -0.72), at(0.20, -0.90, -0.667), at(0.22, -1.40, -0.667),
                             at(0.20, rear, -0.705)],
                            0.0075, 3, 6)
