"""The tyres. A tyre stays still while its rim turns: in the sim its texture slides round it. So its texture
coordinates are one straight strip: u runs once round the wheel, 0 to 1, backwards at the top; v runs from the left
bead to the right one, on every wheel alike, so that nothing is mirrored.
"""
import math

import numpy as np

from blender import kit
from blender.gear import finish
from blender.gear.solids import FULL

STEPS = 36


def crown(across, size, bead):
    """The radius of tread and shoulder at a distance from the tyre's middle."""
    middle = bead + (size["radius"] - bead) * 0.52
    share = min(1.0, abs(across) / (size["width"] / 2))
    return middle + (size["radius"] - middle) * (1 - share ** 2.9) ** (1 / 2.35)


def half_profile(size, rim, grooves, groove_wide, groove_deep):
    """(across, radius) from the middle of the tread out to the bead inside the rim's flange."""
    half, bead = size["width"] / 2, rim["bead"]
    line = [(0.0, crown(0, size, bead))]
    for groove in grooves:
        line += [(groove - groove_wide / 2, crown(groove, size, bead)),
                 (groove, crown(groove, size, bead) - groove_deep),
                 (groove + groove_wide / 2, crown(groove, size, bead))]
    line += [(half * share, crown(half * share, size, bead)) for share in (0.82, 0.94)]
    middle = bead + (size["radius"] - bead) * 0.52
    foot, foot_radius = rim["flange at"] - 0.003, rim["flange"] + 0.003
    line.append((half, middle))
    line += [(half - (half - foot) * share ** 2.2, middle + (foot_radius - middle) * share) for share in (0.5, 1.0)]
    return line + [(rim["flange at"] - 0.0105, bead + (rim["flange"] - bead) * 0.6),
                   (rim["flange at"] - 0.024, bead + 0.001)]


def tyre(name, size, rim, grooves, into, hangs, at, wide=0.0068, deep=0.0075):
    """A tyre in the aircraft's axes round a cross axle. `at` is its place in the axes of what it hangs on."""
    outer = half_profile(size, rim, grooves, wide, deep)
    rows = [(-across, radius) for across, radius in outer[:0:-1]] + outer
    lengths = np.concatenate([[0.0], np.cumsum(np.hypot(*np.diff(np.array(rows), axis=0).T))])
    across_uv = lengths / lengths[-1]
    points = [(across, -radius * math.sin(FULL * i / STEPS), radius * math.cos(FULL * i / STEPS))
              for i in range(STEPS) for across, radius in rows]
    faces, uv, count = [], [], len(rows)
    for i in range(STEPS):
        here, there = i * count, (i + 1) % STEPS * count
        for j in range(count - 1):
            faces.append((here + j, there + j, there + j + 1, here + j + 1))
            uv += [(i / STEPS, across_uv[j]), ((i + 1) / STEPS, across_uv[j]),
                   ((i + 1) / STEPS, across_uv[j + 1]), (i / STEPS, across_uv[j + 1])]
    made = kit.mesh(name, points, faces, "RUBBER", into, hangs, at, uv=uv, sharp=180)
    finish.shade(made.data, 180)
    return made
