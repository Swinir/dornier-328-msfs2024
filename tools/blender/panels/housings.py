"""The boxes round the panels: the pedestal's sides with their pale flanges, and the plates between its parts."""
import math

import numpy as np
from mathutils import Vector

from blender.panels import paints
from blender.panels.board import make
from blender.panels.places import (AFT, AFT_LENGTH, COVER_REAR, DRUM_CENTRE, DRUM_FRONT, DRUM_HALF, DRUM_REAR, FLOOR,
                                   PEDESTAL_HALF, SLOPE, drum)
from blender.panels.solids import Solid

FLANGE = 0.0100             # the pale edge that stands beside the panels
SOFT, TURNS = 0.0030, [math.radians(22.5 * i) for i in range(5)]      # its rounded edges
PROUD = 0.0080              # and how far it stands above them
STEP, ROUND = 0.012, 4      # metres between its points, and over how many of them its corners are rounded


def half_width(y):
    """Half the pedestal's outer width at a place along it (photo 031)."""
    if y >= PEDESTAL_HALF[0][0]:
        return PEDESTAL_HALF[0][1]
    for (one, wide), (other, next_wide) in zip(PEDESTAL_HALF, PEDESTAL_HALF[1:]):
        if one >= y >= other:
            return wide + (next_wide - wide) * (one - y) / (one - other)
    return PEDESTAL_HALF[-1][1]


def rim():
    """The upper edge of the sides from the main panel to the rear end: (y, z) of the panels beside it."""
    line = [SLOPE.at(0, v) for v in (0.012, -0.04, -0.085, -0.115, -0.145, -0.175, -0.205, -0.225)]
    line += [drum(angle) for angle in (-7.5, -3, 2, 6, 10, 14, 19, 24, 29, 34, DRUM_REAR)]
    line += [AFT.at(0, v) for v in (0.12, 0.06, 0.0)]
    end = AFT.at(0, COVER_REAR - AFT.origin.y + 0.004)
    return [(point.y, point.z) for point in line + [end]]


def edge():
    """The rim as (y, z, half width) at even steps, its corners rounded: from the radio slope to the lever drum it runs
    in one curve (photos 031 and 035). At the drum's front end it is level with the drum, elsewhere it stands proud."""
    line = rim()
    spots, run = np.array([(y, z, half_width(y)) for y, z in line]), [0.0]
    for one, other in zip(line, line[1:]):
        run.append(run[-1] + math.dist(one, other))
    even = np.linspace(0.0, run[-1], round(run[-1] / STEP) + 1)
    beyond = np.concatenate([-even[1:ROUND * 3][::-1], even, 2 * run[-1] - even[-ROUND * 3:-1][::-1]])
    found = []
    for value in spots.T:
        inside = np.interp(np.clip(beyond, 0.0, run[-1]), run, value)
        ends = np.where(beyond < 0, 2 * value[0] - np.interp(-beyond, run, value), inside)
        ends = np.where(beyond > run[-1], 2 * value[-1] - np.interp(2 * run[-1] - beyond, run, value), ends)
        weight = np.exp(-((even[:, None] - beyond[None, :]) / (ROUND * STEP)) ** 2 / 2)
        found.append((weight * ends).sum(1) / weight.sum(1))
    return list(zip(*(one.tolist() for one in found)))


def side(way):
    """One side: a pale wall down to the floor whose upper edge folds inwards round the panels."""
    solid, line = Solid(), edge()
    for y, z, wide in line:
        top = z + PROUD
        sill = FLOOR if y < -1.95 else FLOOR + 0.10
        section = [(0.04 * wide, sill), (0.0, top - 0.0650)]
        section += [(SOFT - SOFT * math.cos(turn), top - SOFT + SOFT * math.sin(turn)) for turn in TURNS]
        section += [(FLANGE - SOFT + SOFT * math.sin(turn), top - SOFT + SOFT * math.cos(turn)) for turn in TURNS]
        section.append((FLANGE, top - 0.050))
        count = len(section)
        solid.points += [(way * (wide - off), y, z) for off, z in section]
    for i in range(len(line) - 1):
        for j in range(count - 1):
            a, b = i * count + j, (i + 1) * count + j
            solid.faces.append((a, b, b + 1, a + 1) if way < 0 else (a, a + 1, b + 1, b))
            solid.paints.append(paints.SIDES)
    last = len(solid.points) - count                            # the rear end of the folded edge is closed
    solid.faces.append(tuple(range(last + 1, last + count))[::way])
    solid.paints.append(paints.SIDES)
    return solid


def between():
    """Blue plates that close the gaps: from the slope to the drum, beside the drum, and the rear end."""
    solid = Solid()

    def plate(points, facing, paint=paints.BLUE):
        first = Vector(points[1]) - Vector(points[0])
        if first.cross(Vector(points[2]) - Vector(points[0])).dot(Vector(facing)) < 0:
            points = points[::-1]
        start = len(solid.points)
        solid.points += [tuple(point) for point in points]
        solid.faces.append(tuple(range(start, start + len(points))))
        solid.paints.append(paint)
    low, high = SLOPE.at(0, -0.236), drum(DRUM_FRONT)
    plate([(-0.188, low.y, low.z), (0.188, low.y, low.z), (0.170, high.y, high.z - 0.012),
           (-0.170, high.y, high.z - 0.012)],
          (0, 0, 1))
    plate([(-DRUM_HALF, high.y, high.z - 0.012), (DRUM_HALF, high.y, high.z - 0.012), (DRUM_HALF, high.y, high.z),
           (-DRUM_HALF, high.y, high.z)], (0, 1, 0))
    angles = [DRUM_FRONT + (DRUM_REAR - DRUM_FRONT) * i / 12 for i in range(13)]
    for way in (-1, 1):                                     # the drum's cheeks, and the lower deck beside them
        plate([drum(angle, way * DRUM_HALF) for angle in angles] + [(way * DRUM_HALF, *_deck(angle)) for angle in
                                                                   (DRUM_REAR, DRUM_FRONT)], (way, 0, 0))
        for one, other in zip(angles, angles[1:]):
            near, far = _deck(one, 0.012), _deck(other, 0.012)
            plate([(way * DRUM_HALF, *near), (way * (half_width(near[0]) - 0.006), *near),
                   (way * (half_width(far[0]) - 0.006), *far), (way * DRUM_HALF, *far)], (0, 0, 1))
    rear, wide = AFT.at(0, COVER_REAR - AFT.origin.y), half_width(COVER_REAR)
    plate([(-wide, rear.y + 0.0045, rear.z), (wide, rear.y + 0.0045, rear.z), (wide * 0.96, rear.y + 0.0045, FLOOR),
           (-wide * 0.96, rear.y + 0.0045, FLOOR)], (0, -1, 0), paints.SIDES)
    join = AFT.at(0, AFT_LENGTH)
    edge = drum(DRUM_REAR)
    plate([(-DRUM_HALF, edge.y, edge.z), (DRUM_HALF, edge.y, edge.z), (DRUM_HALF, join.y, join.z - 0.006),
           (-DRUM_HALF, join.y, join.z - 0.006)], (0, -1, 0.3))
    return solid


def _deck(angle, below=0.020):
    """(y, z) of the deck beside the drum, a little under its surface."""
    radians, far = math.radians(angle), 0.300 - below
    return DRUM_CENTRE[0] - far * math.sin(radians), DRUM_CENTRE[1] + far * math.cos(radians)


def build(into):
    """The sides and front of the pedestal."""
    for way, name in ((-1, "L"), (1, "R")):
        make("PANELS_PEDESTAL_SIDE_" + name, side(way), into, sharp=50)
    make("PANELS_PEDESTAL_PLATES", between(), into)
