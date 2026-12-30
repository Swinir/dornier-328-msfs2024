"""Walls of single sheets, and frames on them, for the insides of the wheel wells."""
import numpy as np

from blender.gear.plates import area, block, fill

Y = np.array([0.0, 1.0, 0.0])
MARGIN = 0.012               # between a well's lower edge and the skin's outside


def facing(part, faces_points, towards=None):
    """Sheets of three or four corners that look towards a place, or the way their corners go round. Corners that fall
    together count once."""
    for corners in faces_points:
        corners = [np.asarray(corner, float) for corner in corners]
        corners = [one for i, one in enumerate(corners) if np.linalg.norm(one - corners[i - 1]) > 1e-5]
        if len(corners) < 3:
            continue
        normal = np.cross(corners[2] - corners[0], corners[-1] - corners[1])
        if np.linalg.norm(normal) < 1e-7:
            continue
        look = towards is None or np.dot(normal, np.asarray(towards) - sum(corners) / len(corners)) > 0
        order = tuple(range(len(corners)))
        part.walls.update(range(len(part.points), len(part.points) + len(corners)))
        part.sheet(corners, [order if look else order[::-1]])


def strips(lines):
    """The four-sided faces between neighbouring lines of points."""
    return [(one[k], one[k + 1], other[k + 1], other[k]) for one, other in zip(lines, lines[1:])
            for k in range(len(one) - 1)]


def frame(part, line, inward, high=0.045, thick=0.004, flange=0.022):
    """A frame along a wall: a web that stands on the line and a flange on its edge. `inward` gives the direction
    into the well at each point."""
    inner = [point + way * high for point, way in zip(line, inward)]
    along = Y * flange
    web = [(k, k + 1, len(line) + k + 1, len(line) + k) for k in range(len(line) - 1)]
    part.sheet([*line, *inner], web)
    part.sheet([*line, *inner], [face[::-1] for face in web])
    for one, other in zip(range(len(line) - 1), range(1, len(line))):
        a, b = inner[one], inner[other]
        middle, long = (a + b) / 2, np.linalg.norm(b - a)
        way = (b - a) / long
        block(part, middle + along * 0.5, way, Y, long + thick, flange, thick, 0.0008)


def wall(part, outline, way):
    """A flat wall across the aircraft that looks forward (1) or back (-1)."""
    flat = [(float(point[0]), float(point[2])) for point in outline]
    if area(flat) < 0:
        flat, outline = flat[::-1], outline[::-1]
    part.sheet(outline, [face if way < 0 else face[::-1] for face in fill([flat])])
