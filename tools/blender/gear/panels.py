"""Door panels: a piece of the body's skin with thickness, ribs on its inside, and the move from closed to open.

A door is made where it lies when closed, so that it follows the skin exactly, and is then turned open about its hinge.
"""
import math

import numpy as np

from blender.gear import skin
from blender.gear.solids import unit

THICK = 0.012       # estimate
GAP = 0.0025        # half the gap between two panels or a panel and the skin


def patch(stations, runs, steps):
    """Skin points (outboard, forward, up) for a panel: one row for each place along the aircraft, `runs(forward)`
    giving where the row starts and stops along the section."""
    grid = []
    for forward in stations:
        start, stop = runs(forward)
        rows = [skin.place(round(float(forward), 5), run) for run in np.linspace(start, stop, steps)]
        grid.append([np.array([row[0], forward, row[1]]) for row in rows])
    return grid


def inward(grid, i, j):
    """The direction into the aircraft at a point of a patch: across the row, in the section's own plane."""
    row = grid[i]
    way = row[min(j + 1, len(row) - 1)] - row[max(j - 1, 0)]
    into = unit(np.array([way[2], 0.0, -way[0]]))
    return into if np.dot(into, np.array([0.0, 0.0, -0.4]) - row[j] * [1, 0, 1]) > 0 else -into


def panel(part, grid, thick=THICK, slant=0.0, inside="PAINT_WHITE"):
    """A solid panel from a patch, in the aircraft's paint outside. `slant` cuts the hinge edge back on the inside, so
    that it does not catch the skin when the door starts to turn."""
    rows, columns = len(grid), len(grid[0])
    outer = [point for row in grid for point in row]
    inner = [grid[i][j] + inward(grid, i, j) * thick for i in range(rows) for j in range(columns)]
    for i in range(rows):
        inner[i * columns] = inner[i * columns] + unit(grid[i][1] - grid[i][0]) * slant
    size = rows * columns

    def number(layer, i, j):
        return layer * size + i * columns + j

    cells = [(i, j) for i in range(rows - 1) for j in range(columns - 1)]
    faces = [(number(0, i, j), number(0, i + 1, j), number(0, i + 1, j + 1), number(0, i, j + 1)) for i, j in cells]
    faces += [(number(1, i, j), number(1, i, j + 1), number(1, i + 1, j + 1), number(1, i + 1, j)) for i, j in cells]
    border = [(i, 0) for i in range(rows)] + [(rows - 1, j) for j in range(1, columns)]
    border += [(i, columns - 1) for i in range(rows - 2, -1, -1)] + [(0, j) for j in range(columns - 2, 0, -1)]
    faces += [(number(1, *one), number(1, *other), number(0, *other), number(0, *one))
              for one, other in zip(border, border[1:] + border[:1])]
    start = len(part.slots)
    part.use("PAINT_BODY").add(outer + inner, faces)
    painted = part.slot
    part.use(inside)
    for i in range(start + len(cells), len(part.slots)):
        part.slots[i] = part.slot
    part.slots[start:start + len(cells)] = [painted] * len(cells)
    return part


def rib(part, line, across, high=0.020, wide=0.024, base=THICK):
    """A hat-shaped stiffener on the inside of a door: `line` holds (skin point, inward direction)."""
    rings = []
    for point, into in line:
        side = unit(across - np.dot(across, into) * into) * wide
        rings.append([point + into * (base - 0.001) - side, point + into * (base + high) - side * 0.5,
                      point + into * (base + high) + side * 0.5, point + into * (base - 0.001) + side])
    part.loft(rings)


def moved(points, closed_pin, open_pin, degrees):
    """Points of a closed door where they lie when it is open: turned about its pin, which goes to its open place."""
    c, s = math.cos(math.radians(degrees)), math.sin(math.radians(degrees))
    points = np.array(points, float).reshape(-1, 3)
    x, z = points[:, 0] - closed_pin[0], points[:, 2] - closed_pin[1]
    points[:, 0], points[:, 2] = open_pin[0] + c * x - s * z, open_pin[1] + s * x + c * z
    return points


def opened(part, closed_pin, open_pin, degrees):
    """Opens a part that was made closed. Keeps the closed places for the livery. Small parts go along."""
    part.livery = [tuple(point) for point in part.points]
    for one in (part, *part.small):
        one.points = list(moved(one.points, closed_pin, open_pin, degrees))
    return part
