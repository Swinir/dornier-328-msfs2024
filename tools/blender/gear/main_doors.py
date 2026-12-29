"""The three panels of a main door, the rod that ties the lower one to the leg, and their hinges.

Photos 005, 009, 010, 015 and 043 show them open, 082, 089 and 090 closed; the operating manual's drawing (14-01-00)
gives their names, the rod and the brush seal along the arch, whose width is from 005. Ribs and hinges are a guess.
"""
import math

import numpy as np

from blender.gear import skin
from blender.gear.fold import turned
from blender.gear.fold_main import flat
from blender.gear.panels import GAP, THICK, inward, moved, opened, panel, patch, rib
from blender.gear.plates import block
from blender.gear.sizes import DOOR_ENDS, DOOR_HIGH_ENDS, DOOR_ROD, DOOR_SEAM, at
from blender.gear.solids import Part, unit

X, Y, Z = np.eye(3)
FRONT, REAR = DOOR_ENDS[0] - GAP, DOOR_ENDS[1] + GAP
EDGE = 0.074                        # width of the screwed plate along the arch, 005 and D-CSNC
TONGUE = 0.200                      # how far the lower panel's front web reaches past the hinge, 005 and 010


def upper(tag, hole):
    """The narrow panel that hinges on the hole's upper edge."""
    doors = hole.doors
    pin = at(doors.hinge[0], sum(DOOR_ENDS) / 2, doors.hinge[1])
    part = Part("GEAR_MAIN_DOOR_UPPER" + tag, pin)
    stations = np.linspace(DOOR_HIGH_ENDS[0] - GAP, DOOR_HIGH_ENDS[1] + GAP, 7)
    grid = patch(stations, lambda y: (hole.high_run(y) + GAP, hole.top_run(y) - GAP), 5)
    panel(part, grid)
    for i in (1, 3, 5):
        rib(part.use("PAINT_WHITE"), [(grid[i][j], inward(grid, i, j)) for j in range(1, 4)], Y, high=0.008)
    _hinges(part, grid, stations)
    return opened(part, doors.hinge, doors.hinge, doors.upper_open)


def middle(tag, hole, upper_part):
    """The big one, which stands on edge beside the leg when open."""
    doors = hole.doors
    pin = at(doors.crest[0], sum(DOOR_ENDS) / 2, doors.crest[1])
    part = Part("GEAR_MAIN_DOOR_MIDDLE" + tag, pin, upper_part)
    grid = patch(np.linspace(FRONT, REAR, 9), lambda y: (hole.top_run(y) + GAP, hole.seam_run(y) - GAP), 7)
    panel(part, grid)
    part.use("PAINT_WHITE")
    for i in (1, 3, 6):                 # between them the shock strut's upper pin swings past
        rib(part, [(grid[i][j], inward(grid, i, j)) for j in range(2, 6)], Y, high=0.014)
    rib(part, [(grid[i][2], inward(grid, i, 2)) for i in range(1, 8)], Z, high=0.010)
    _flap(part, hole)
    return opened(part, doors.top, doors.crest, doors.middle_open)


def _flap(part, hole):
    """A flap over the hinge line on the inside. The skin is not quite straight there, so the panels part by some
    centimetres at the ends when the door opens. A guess."""
    rings = []
    for y in np.linspace(FRONT - 0.012, REAR + 0.012, 9):
        grid = patch([y], lambda y: (hole.seam_run(y) - 0.030, hole.seam_run(y) + 0.040), 3)
        ends = [(grid[0][j], inward(grid, 0, j)) for j in (0, 2)]
        rings.append([point + into * deep for (point, into), deep in zip(
            (ends[0], ends[1], ends[1], ends[0]), (THICK - 0.001, THICK + 0.001, THICK + 0.003, THICK + 0.003))])
    part.use("PAINT_WHITE").loft(rings)


def lower(tag, hole, middle_part):
    """Made closed; open it stands out over the wheels. Its origin is on the hinge between the two panels."""
    doors = hole.doors
    pin = at(DOOR_SEAM[0], sum(DOOR_ENDS) / 2, DOOR_SEAM[2])
    part = Part("GEAR_MAIN_DOOR_LOWER" + tag, pin, middle_part)
    stations = [FRONT] + [y for y in hole.stations(16) if REAR < y < FRONT] + [REAR]
    grid = patch(stations, lambda y: (hole.seam_run(y) + GAP, hole.low_run(y) - GAP), 9)
    panel(part, grid)
    part.use("PAINT_WHITE")
    for y, last in ((FRONT - 0.050, 8), (hole.forward + 0.19, 6), (hole.forward - 0.16, 6), (REAR + 0.050, 8)):
        i = min(range(len(stations)), key=lambda i: abs(stations[i] - y))
        rib(part, [(grid[i][j], inward(grid, i, j)) for j in range(1, last)], Y, high=0.016)
    for j in (1, 4):
        rib(part, [(grid[i][j], inward(grid, i, j)) for i in range(2, len(stations) - 2)], X, high=0.010)
    _web(part, hole)
    _brush(part, hole, grid, stations)
    _arch_screws(part.details("SCREWS", 2).use("STEEL"), hole)
    _rod_bracket(part, doors)
    _hinges(part, grid, stations)
    return opened(part, doors.seam, flat(DOOR_SEAM), doors.lower_open)


def lower_open(doors, points):
    """Places on the closed lower panel where they lie with the gear down."""
    return moved(points, doors.seam, flat(DOOR_SEAM), doors.lower_open)


def arch_line(hole, off, steps):
    """Points on the skin that lie `off` metres outside the wheel arch, front to rear, as far as the panel goes."""
    radius, line = hole.radius + off, []
    for turn in np.linspace(1.45, -1.45, steps):
        out, y = hole.wheel + radius * math.cos(turn), hole.forward + radius * math.sin(turn)
        if REAR < y < FRONT and out > hole.low_width(y) + 0.004:
            line.append(at(out, y, skin.belly(out, y)))
    return line


def _arch_screws(screws, hole):
    """The single screws that hold the plate along the arch."""
    for place in arch_line(hole, EDGE - 0.012, 11):
        beside = at(place[0] + 0.01, place[1], skin.belly(place[0] + 0.01, place[1]))
        out = unit(np.cross(beside - place, Y))
        screws.turn(place - Z * 0.0002, out if out[2] < 0 else -out, [(0, 0.0042), (0.0012, 0.0036), (0.0016, 0)], 6)


def _web(part, hole):
    """The web along the panel's front edge. It narrows to the lower corner and reaches past the hinge as a tongue."""
    y, rings = FRONT - 0.004, []
    for run in np.linspace(hole.seam_run(FRONT) - TONGUE, hole.low_run(FRONT) - 0.010, 14):
        here, further = (skin.place(FRONT, run + more) for more in (0.0, 0.002))
        into = unit(at(further[1] - here[1], 0, here[0] - further[0]))
        share = min(1.0, (hole.low_run(FRONT) - run) / 0.45)
        depth = 0.006 + 0.044 * share
        low, high = (at(here[0], y, here[1]) + into * off for off in (THICK + 0.004, THICK + 0.004 + depth))
        rings.append([low, high, high - Y * 0.006, low - Y * 0.006])
    part.loft(rings)


def _brush(part, hole, grid, stations):
    """The brush seal along the arch, which closes the gap to the tyre: a strip that holds it, and its bristles."""
    holder, bristles = [], []
    for i, y in enumerate(stations):
        if abs(y - hole.forward) < 0.3025:
            edge, into = grid[i][-1], inward(grid, i, 8)
            to_wheel = unit(np.array([hole.wheel, hole.forward, edge[2]]) - edge)
            holder.append([edge + to_wheel * along + into * deep for along, deep in (
                (-0.016, THICK - 0.001), (0.004, THICK - 0.001), (0.004, 0.017), (-0.016, 0.017))])
            bristles.append([edge + to_wheel * along + into * deep for along, deep in (
                (0.003, 0.012), (0.045, 0.011), (0.045, 0.013), (0.003, 0.016))])
    part.use("CADMIUM").loft(holder)
    part.use("RUBBER").loft(bristles)


def rod_place(doors, closed=False):
    """The rod's end on the lower panel."""
    place = doors.rod_low
    if closed:
        place = turned(place - flat(DOOR_SEAM), (0, 0), -doors.lower_open) + doors.seam
    return at(place[0], DOOR_ROD[1], place[1])


def _rod_bracket(part, doors):
    end = rod_place(doors, closed=True)
    run = doors.seam_run + doors.rod_along
    here, further = (skin.place(end[1], run + more) for more in (0.0, 0.001))
    skinward = -unit(at(further[1] - here[1], 0, here[0] - further[0]))
    for face in (-1, 1):
        block(part.use("PAINT_GREY"), end + skinward * 0.004 + Y * face * 0.015, skinward, np.cross(skinward, Y), 0.024,
              0.026, 0.008)
    part.use("STEEL").bar(end - Y * 0.022, end + Y * 0.022, 0.005)


def _hinges(part, grid, stations):
    """Two hinge pins along the panel's upper edge."""
    for y in (stations[0] - 0.110, stations[-1] + 0.110):
        i = min(range(len(stations)), key=lambda i: abs(stations[i] - y))
        seam = grid[i][0] + inward(grid, i, 0) * (THICK + 0.002)
        part.use("STEEL").bar(seam - Y * 0.045, seam + Y * 0.045, 0.0055)


def rod(tag, body, doors):
    """From the clamp round the leg to the lower panel."""
    end = rod_place(doors)
    part, way = Part("GEAR_MAIN_DOOR_ROD" + tag, DOOR_ROD, body).use("PAINT_GREY"), unit(end - DOOR_ROD)
    part.bar(DOOR_ROD + way * 0.010, end - way * 0.010, 0.0085)
    for place in (DOOR_ROD, end):
        part.use("STEEL").washer(place, Y, 0.0050, 0.0130, 0.014, 10)
    return part
