"""The lining of side walls and ceiling with its openings, the reveals of windows and doors, and the joints between the
panels. Where the bins and the galley hide it there is none."""
import math

from mathutils import Vector

from blender.body import grid, openings, sheets, windows
from blender.cabin import section
from blender.cabin.parts import Parts, soft
from blender.cabin.places import (AISLE_FLOOR, BINS, FRONT, GALLEY, HOLD, HOLD_FLOOR, LAVATORY, LINING, PLATFORM, REAR,
                                  SERVICE_DUCT, WINDBREAK)

WINDOW_GROW = 0.034  # the reveal is so much wider at the lining than the glass: photos 126 and 127
# How far the lining stays outside each door's opening: in front, behind, above and below. The large doors' openings
# reach below the floor, so that no kerb stands at the sill; above there is room for the arms that guide the doors.
DOOR_GROW = {"ENTRANCE": (0.008, 0.014, 0.008, 0.100), "CARGO": (0.018, 0.012, 0.060, 0.100),
             "SERVICE": (0.008, 0.010, 0.060, 0.100), "EXIT_LEFT": (0.008,) * 4, "EXIT_RIGHT": (0.008,) * 4}
# From the lining's edge towards the opening's middle, and metres inside the skin.
WINDOW_REVEAL = ((0.0, LINING), (0.007, LINING - 0.006), (0.030, windows.DEPTH - 0.003))
DOOR_REVEAL = ((0.0, LINING), (0.003, windows.DEPTH + 0.002))
SIDE_TOP = 0.500             # the side walls end behind the bins and the service duct
ROWS = [i / 26 for i in range(52)] + [2.0]


def cuts():
    """The outlines of all openings in the lining, on the flat sheet: {name: outline}."""
    found = {}
    for name, (ahead, behind, above, below) in DOOR_GROW.items():
        side, front, rear, top, bottom, radius = openings.DOORS[name]
        found[name] = grid.flat(openings.girded(side, front - ahead, rear + behind, top + above, bottom - below,
                                                radius + 0.008, 4))
    for side, letter in ((-1, "L"), (1, "R")):
        for number, middle in windows.outlines(side):
            found["WINDOW_%d_%s" % (number, letter)] = grid.flat(openings.window(middle, side, WINDOW_GROW, 6))
    return found


def wanted(point):
    """Whether the cabin's lining is seen at a place."""
    back = -point.y
    if point.z < AISLE_FLOOR - 0.10:
        return False
    if point.x > BINS[-1][0] + 0.15 and not GALLEY[1] < back < REAR:
        return back < GALLEY[0] and point.z < SIDE_TOP
    if point.x < SERVICE_DUCT[-1][0] - 0.18 and back > WINDBREAK[1]:
        return point.z < SIDE_TOP
    return True


def lay(name, marks, outlines, into, seen):
    """The lining between the first and the last of the marks, distances behind the nose."""
    inside = [line for line in outlines if marks[0] < line[0][0] < marks[-1]]
    across = grid.steps([(mark, 0.40) for mark in marks[:-1]] + [(marks[-1], None)])
    faces = []
    for face in grid.net(across, ROWS, inside, margin=0.10):
        centre = [sum(place[k] for place in face) / len(face) for k in (0, 1)]
        if seen(section.at(centre)[0]):
            faces.append(face)
    return sheets.lay(name, faces, "TRIM_LIGHT", into, inwards=True, find=section.at)


def reveal(parts, outline, profile, material):
    """The walls of one opening, from the lining outwards to the body's own frame."""
    ends = [section.at(place) for place in outline]
    middle = sum((point for point, _ in ends), Vector()) / len(ends)
    rings = []
    for i, (point, out) in enumerate(ends):
        along = (ends[(i + 1) % len(ends)][0] - ends[i - 1][0]).normalized()
        inward = out.cross(along).normalized()
        if inward.dot(middle - point) < 0:
            inward = -inward
        rings.append([point + inward * far + out * (LINING - deep) for far, deep in profile])
    count, size = len(rings), len(profile)
    points = [point for ring in rings for point in ring]
    faces = [[i * size + k, (i + 1) % count * size + k, (i + 1) % count * size + k + 1, i * size + k + 1]
             for i in range(count) for k in range(size - 1)]
    a, b, c, _ = (points[i] for i in faces[0])
    if (b - a).cross(c - b).dot(middle - a) < 0:
        faces = [face[::-1] for face in faces]
    parts.add(points, faces, material)


def joint(parts, back, low, high, side, material="PLASTIC_WHITE", wide=0.012):
    """A strip over the joint of two panels, up the side wall or along the ceiling between two angles."""
    rows = [low + (high - low) * i / 12 for i in range(13)]
    lines = [[section.at_angle(back + shift, side * angle, LINING + 0.004)[0] for angle in rows]
             for shift in (-wide / 2, wide / 2)]
    parts.band(*lines, -section.at_angle(back, side * (low + high) / 2)[1], material)


def joints(into):
    """One joint between every two windows on both sides, and some across the ceiling (photos 125 to 127)."""
    parts = Parts()
    for side, middles in ((-1, openings.WINDOWS_LEFT), (1, openings.WINDOWS_RIGHT)):
        for one, other in zip(middles, middles[1:]):
            back = (one + other) / 2
            name = "EXIT_LEFT" if side < 0 else "EXIT_RIGHT"
            if openings.DOORS[name][1] - 0.05 < back < openings.DOORS[name][2] + 0.05:
                continue
            low = abs(section.angle_at(back, PLATFORM, side))
            joint(parts, back, abs(section.angle_at(back, 0.44, side)), low, side)
    for back in (5.35, 6.95, 8.55, 10.15, 11.75, 12.95):
        joint(parts, back, -0.05, math.asin(0.57 / 1.08), -1)
    return parts.made("CABIN_LINING_JOINTS", into, detail=1)


def panel_lines(into):
    """The fine raised line round the upper part of each side panel (photos of three 328-110 and -100)."""
    parts = Parts()
    for side, middles in ((-1, openings.WINDOWS_LEFT), (1, openings.WINDOWS_RIGHT)):
        door = openings.DOORS["EXIT_LEFT" if side < 0 else "EXIT_RIGHT"]
        for i, middle in enumerate(middles):
            front = (middles[i - 1] + middle) / 2 if i else middle - 0.39
            rear = (middle + middles[i + 1]) / 2 if i + 1 < len(middles) else middle + 0.39
            if front < door[2] + 0.10 and rear > door[1] - 0.10 or rear - front > 1.0:
                continue
            front, rear = front + 0.060, rear - 0.060
            rows = (-0.80, -0.60, -0.40, -0.20, 0.0)
            line = [(front, z) for z in rows]
            line += soft([(front, 0.0), (front, 0.270), (rear, 0.270), (rear, 0.0)], 0.110, 5)[6:18]
            line += [(rear, z) for z in rows[::-1]]
            sides = []
            for shift in (-0.004, 0.004):
                spots = [(back + (shift if back < middle else -shift), z - (shift if z > 0.2 else 0))
                         for back, z in line]
                sides.append([section.at_angle(back, section.angle_at(back, z, side), LINING + 0.005)[0]
                              for back, z in spots])
            parts.band(*sides, (-side, 0, 0), "PLASTIC_WHITE")
    parts.made("CABIN_PANEL_LINES", into, detail=1)


def build(into):
    """Cabin and baggage compartment."""
    outlines = cuts()
    lay("CABIN_LINING", (FRONT, WINDBREAK[1], GALLEY[0], GALLEY[1], LAVATORY, REAR), outlines.values(), into, wanted)
    lay("CABIN_HOLD_LINING", HOLD, outlines.values(), into, lambda point: point.z > HOLD_FLOOR - 0.10)
    parts = Parts()
    for name, outline in outlines.items():
        profile = WINDOW_REVEAL if name.startswith("WINDOW") else DOOR_REVEAL
        reveal(parts, outline, profile, "TRIM_LIGHT")
    parts.made("CABIN_REVEALS", into, sharp=50.0)
    joints(into)
    panel_lines(into)
