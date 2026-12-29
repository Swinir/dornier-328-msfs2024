"""The flaps: one on each side of the nacelle's middle, turning together about pins far under the wing, so that they
move back as they go down and open a slot. Their hinge arms are inside the fairings of supports.py.

Dropped hinges, not rails: seen in the flap support drawing of ASB-328-57-044 and in photos 042, 082 and 094.
"""
import math

from blender import kit
from blender.wing import layout, shape, supports
from blender.wing.layout import on, share_for, spread
from blender.wing.sheet import Sheet

TURNS = ((0, 0), (37.5, 12), (62.5, 20), (100, 32))  # operating manual, page 359
HINGE_BACK, HINGE_DROP = 9.300, 0.300  # the pins: behind the nose, under the lower skin (photos 009, 010, 013)
# Under the spoilers the flap's top lies this deep below the wing's outline: (behind the nose, depth)
UNDER = ((9.285, 0.034), (9.34, 0.026), (9.42, 0.019), (9.505, 0.0095), (9.522, 0.004), (9.57, 0.0))


def hinge(side):
    """A point of the hinge line at the split of the flap, and the line's direction, always towards the right."""
    inner, outer = layout.SUPPORTS[0], layout.SUPPORTS[-1]
    low, high = (on(x, HINGE_BACK, False)[2] - HINGE_DROP for x in (inner, outer))
    slope = (high - low) / (outer - inner)
    size = math.hypot(1, slope)
    middle = layout.FLAP_SPLIT
    return (side * middle, -HINGE_BACK, low + slope * (middle - inner)), (1 / size, 0, side * slope / size)


def section(x):
    """The flap's outline: its top from the trailing edge to the nose, and its underside back again."""
    ends = [share_for(x, UNDER[-1][0], True), share_for(x, 9.36, False)]
    top = [shape.surface(x, share, True) for share in spread(1.0, ends[0], 4)]
    top += [on(x, back, True, depth) for back, depth in UNDER[-2::-1]]
    high, low = top[-1][2], on(x, 9.29, False)[2]
    middle, tall = low + 0.52 * (high - low), high - low
    nose = [(x, -(layout.FLAP_NOSE + 0.047 * (1 - math.cos(math.radians(turn)))),
             middle + tall * (0.48 if turn > 0 else 0.52) * math.sin(math.radians(turn)))
            for turn in (62, 35, 10, -15, -40, -65)]
    bottom = [on(x, 9.29, False)] + [shape.surface(x, share, False) for share in spread(ends[1], 1.0, 5)]
    return top, nose, bottom


def shrunk(line, middle, share=0.94):
    """A section drawn in a little towards its middle: the rounded edge of a flap's end."""
    return [(x, middle[1] + (y - middle[1]) * (0.5 + share / 2), middle[2] + (z - middle[2]) * share)
            for x, y, z in line]


def panel(sheet, low, high):
    """One flap between two places across, with rounded ends."""
    inside = [x for x in (1.3, 2.0, 2.8, 3.518, 4.127, 5.0, 5.9) if low < x < high]
    xs = [low, low + 0.004, *inside, high - 0.004, high]
    lines = [section(x) for x in xs]
    for i in (0, -1):
        middle = on(xs[i], 9.42, False, 0.03)
        lines[i] = [shrunk(part, middle) for part in lines[i]]
    for number, (material, zone) in enumerate((("PAINT_WINGS", "top"), ("BLACK", "top"), ("PAINT_WINGS", "bottom"))):
        parts = [line[number] for line in lines]
        if number == 1:  # the nose and the part of the top that the spoilers cover are dark (photo 097)
            parts = [line[0][5:] + line[1] + line[2][:1] for line in lines]
        elif number == 0:
            parts = [part[:6] for part in parts]
        sheet.loft(parts, material, zone)
    sheet.loft([[line[0][0], line[2][-1]] for line in lines], "PAINT_WHITE")
    for i in (0, -1):
        sheet.add(lines[i][0] + lines[i][1] + lines[i][2], "PAINT_WHITE")


def make(into):
    """The four flaps with the rear halves of their supports' fairings."""
    split, gap = layout.FLAP_SPLIT, layout.GAP
    spans = {"INNER": (layout.FLAP[0] + gap, split - gap), "OUTER": (split + gap, layout.FLAP[1] - gap)}
    for side, letter in ((-1, "L"), (1, "R")):
        origin, axis = hinge(side)
        for name, (low, high) in spans.items():
            sheet = Sheet(side)
            panel(sheet, low, high)
            supports.rear_halves(sheet, low, high)
            made = sheet.make("WING_FLAP_%s_%s" % (name, letter), into, origin=origin)
            supports.soot("WING_FLAP_SOOT_%s_%s" % (name, letter), side, low, high, made, into)
            kit.moves(made, "FLAPS", [(at, {"turn": (axis, turn)}) for at, turn in TURNS])
