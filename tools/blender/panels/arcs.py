"""Shapes that lie on the drum of the levers: strips, ridges and letters, placed by x and by degrees from the top.

Solids here are in the drum's own axes: x to the right, y forward, z up, the origin on the drum's axis."""
import math

from mathutils import Matrix

from blender import decals
from blender.panels.board import LIT
from blender.panels.places import DRUM_CENTRE, DRUM_RADIUS, drum
from blender.panels.solids import Solid, tube

STEP = 3.0                  # degrees between the points of an arc: 0.1 mm off the true circle at most


def spot(x, degrees, far):
    """A place at a distance from the drum's axis."""
    angle = math.radians(degrees)
    return (x, -far * math.sin(angle), far * math.cos(angle))


def stations(start, end):
    """The angles from start to end in steps small enough to look round."""
    count = max(1, math.ceil(abs(end - start) / STEP))
    return [start + (end - start) * i / count for i in range(count + 1)]


def height(value, angle):
    """A height over the drum, which is a number or a function of the angle."""
    return value(angle) if callable(value) else value


def strip(left, right, start, end, paint, above=0.0, narrow=None):
    """A strip round the drum, `above` its surface. `narrow` = (left, right) at the front end, for a wedge."""
    angles = stations(start, end)
    ends, solid = narrow or (left, right), Solid()
    for i, angle in enumerate(angles):
        share, far = i / (len(angles) - 1), DRUM_RADIUS + height(above, angle)
        solid.points += [spot(ends[0] + (left - ends[0]) * share, angle, far),
                         spot(ends[1] + (right - ends[1]) * share, angle, far)]
    for i in range(len(angles) - 1):
        solid.faces.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
        solid.paints.append(paint)
    return solid


def wall(x, start, end, low, high, paint, way):
    """An upright side along an arc between two heights over the drum, looking to the left (-1) or the right (1)."""
    angles, solid = stations(start, end), Solid()
    for angle in angles:
        solid.points += [spot(x, angle, DRUM_RADIUS + height(value, angle)) for value in (low, high)]
    for i in range(len(angles) - 1):
        face = (2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2)
        solid.faces.append(face if way < 0 else face[::-1])
        solid.paints.append(paint)
    return solid


def slab(left, right, angle, low, high, paint, way):
    """A flat end across the drum at an angle, between two heights over it, looking forward (1) or backward (-1)."""
    low, high = DRUM_RADIUS + low, DRUM_RADIUS + high
    points = [spot(left, angle, low), spot(right, angle, low), spot(right, angle, high), spot(left, angle, high)]
    return Solid(points, [(0, 1, 2, 3) if way < 0 else (3, 2, 1, 0)], [paint])


def ridge(x, start, end, radius, paint, above=0.0):
    """A round bead along an arc."""
    return tube([spot(x, angle, DRUM_RADIUS + above) for angle in stations(start, end)], radius, paint, 6)


def matrix(x=0.0, degrees=0.0):
    """Where a lever's axes stand: the origin on the drum's axis, z along the lever."""
    return Matrix.Translation((x, *DRUM_CENTRE)) @ Matrix.Rotation(math.radians(degrees), 4, "X")


def text(name, words, x, degrees, height, into, colour=LIT, above=0.0, upright=0.0):
    """Letters on the drum, their top to the front."""
    angle, side = math.radians(degrees), math.radians(upright)
    ahead, out = (0.0, math.cos(angle), math.sin(angle)), (0.0, -math.sin(angle), math.cos(angle))
    up = (-math.sin(side), ahead[1] * math.cos(side), ahead[2] * math.cos(side))
    made = decals.label(name, words, height, drum(degrees, x, above + 0.0003), out, up, None, into, "DECAL_COCKPIT",
                        colour, "lit")
    made["glow"] = "PEDESTAL"
    return made
