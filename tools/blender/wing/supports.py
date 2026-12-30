"""The fairings of the flaps' hinge arms under the wing. Each is cut in two at the hinge: the front half is fixed to
the wing, the rear half moves with the flap (photos 009, 010, 013, 042, 082, 090)."""
import bpy
import numpy as np

from blender import kit
from blender.textures import dirt
from blender.wing import layout, shape
from blender.wing.layout import on
from blender.wing.sheet import Sheet

WIDE = 0.075        # half the width where they meet the wing: photo 042
# Outlines from the side: (behind the nose, metres under the wing's lower skin)
FRONT = ((8.90, -0.004), (8.93, 0.045), (8.99, 0.125), (9.05, 0.200), (9.11, 0.270), (9.155, 0.315), (9.20, 0.338),
         (9.277, 0.342))
REAR = ((9.291, 0.318), (9.312, 0.342), (9.42, 0.338), (9.475, 0.322), (9.53, 0.275), (9.60, 0.200), (9.67, 0.120),
        (9.73, 0.045), (9.765, -0.002))  # its lowest front corner is cut off: it swings forward as the flap goes down
MIDDLE = (3.25, 3.86)  # the wide fairing behind the nacelle, on the flap (photos 009, 013, 090, 094)
MIDDLE_REAR = ((9.262, 0.345), (9.36, 0.340), (9.47, 0.318), (9.58, 0.275), (9.70, 0.205), (9.82, 0.130), (9.94, 0.060),
               (10.04, 0.012))
HOT = 0.55             # its lowest part, near the exhaust, is bare grey metal (090, 005): this share of its half width


def blade(sheet, x, outline, closed_end):
    """One half of a slim fairing: V-shaped, its sides hollow at the top where they flare into the wing."""
    rings = []
    for back, depth in outline:
        ends = min(1.0, 0.12 + abs(back - outline[closed_end][0]) / 0.30)
        wide, high = WIDE * ends, max(depth, 0.0) + 0.012
        if depth < 0.01:
            wide *= 0.6
        level = [(1.0, 0.0), (0.66, 0.10), (0.52, 0.35), (0.40, 0.72), (0.24, 0.93), (0.0, 1.0)]
        right = [(x + wide * out, back, high * down) for out, down in level]
        ring = right + [(2 * x - spot, back, down) for spot, back, down in right[-2::-1]]
        sunk = 0.012 if closed_end or back < layout.SKIN_END else -0.002  # not into the flap behind the fixed skin
        rings.append([on(spot, back, False, sunk - down) for spot, back, down in ring])
    sheet.loft(rings, "PAINT_WHITE")
    for ring in (rings[0], rings[-1]):
        sheet.add(ring, "PAINT_WHITE")
    for one, other in zip(rings, rings[1:]):
        sheet.add((one[0], one[-1], other[-1], other[0]), "PAINT_WHITE")


def rings_of_middle(low, high):
    """The part of the wide fairing behind the nacelle that belongs to one of the two flaps: nine points across at
    each place back, and how far out each column is, 0 in the middle and 1 at the fairing's edge."""
    left, right = max(low, MIDDLE[0]), min(high, MIDDLE[1])
    centre, half = sum(MIDDLE) / 2, (MIDDLE[1] - MIDDLE[0]) / 2
    rings = []
    for back, depth in MIDDLE_REAR:
        narrow = half * (1 - 0.55 * max(0.0, (back - 9.45) / 0.55) ** 1.4)
        ring = []
        for i in range(9):
            x = centre + narrow * ((left + (right - left) * i / 8) - centre) / half
            out = abs(x - centre) / narrow
            ring.append(_under(x, back, depth * (1 - out ** 3.2) ** 0.55 if out < 1 else -0.012))
        rings.append(ring)
    return rings, [(left + (right - left) * i / 8 - centre) / half for i in range(9)]


def middle(sheet, low, high):
    """That part of the fairing with its bare metal, its top and its ends."""
    rings, outs = rings_of_middle(low, high)
    for one, other in zip(rings, rings[1:]):
        for i in range(8):
            across = abs(outs[i] + outs[i + 1]) / 2
            hot = across < HOT and one[0][1] > -9.75
            for corners in ((one[i], one[i + 1], other[i + 1]), (one[i], other[i + 1], other[i])):  # as soot() has them
                sheet.add(corners, "STEEL" if hot else "PAINT_WHITE")
    tops = [[_under(ring[i][0], -ring[i][1], -0.012) for i in range(9)] for ring in rings]
    sheet.loft(tops, "PAINT_WHITE")
    for i in (0, -1):
        sheet.strip([ring[i] for ring in rings], [top[i] for top in tops], "PAINT_GREY")
        sheet.strip(rings[i], tops[i], "PAINT_GREY")


def soot(name, side, low, high, flap, into):
    """The exhaust's soot on that part of the fairing: one plume over both flaps, straight back with the flow. It lies
    0.8 mm off the skin and moves with the flap. How dark
    and long it is, is an estimate: photo 090 shows a clean one."""
    rings, outs = rings_of_middle(low, high)
    places = np.array(rings)
    out = np.cross(np.gradient(places, axis=0), np.gradient(places, axis=1))
    out *= np.sign(-out[..., 2:]) / np.linalg.norm(out, axis=-1, keepdims=True)
    places = (places + 0.0008 * out) * (side, 1, 1)
    bottom, top = dirt.ROWS["soot"]
    backs = np.array([back for back, _ in MIDDLE_REAR])
    down = (backs - backs[0]) / (backs[-1] - backs[0])
    faces, uv = [], []
    for row in range(len(rings) - 1):
        for i in range(8):
            for more in ((row, i + 1), (row + 1, i + 1)), ((row + 1, i + 1), (row + 1, i)):
                corners = [(row, i), *more][::side]    # seen from below
                faces.append([9 * one + column for one, column in corners])
                uv += [((outs[column] + 1) / 2, top - (top - bottom) * down[one]) for one, column in corners]
    bpy.context.view_layer.update()  # the flap was just made and has no place in the world until then
    made = kit.mesh(name, places.reshape(-1, 3) - np.array(flap.matrix_world.translation), faces, "DECAL_DIRT", into,
                    flap, uv=uv, sharp=180)
    made["detail"] = 1


def _under(x, back, depth):
    """A point under the lower skin; behind the trailing edge the skin is taken to run on."""
    last = shape.trailing(x) - 0.01
    place = on(x, min(back, last), False, -depth)
    return x, -back, place[2]


def rear_halves(sheet, low, high):
    """The halves on the flap between two places across."""
    for x in layout.SUPPORTS:
        if low < x < high:
            blade(sheet, x, REAR, -1)
    middle(sheet, low, high)


def make(into):
    """The fixed halves."""
    for side, letter in ((-1, "L"), (1, "R")):
        sheet = Sheet(side)
        for x in layout.SUPPORTS:
            blade(sheet, x, FRONT, 0)
        sheet.make("WING_FLAP_SUPPORTS_" + letter, into)
