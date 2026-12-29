"""The spoilers on the wing's top in front of the flap: two ground spoilers and the roll spoiler on each side."""
import math

from blender import kit
from blender.wing import layout
from blender.wing.layout import on
from blender.wing.sheet import Sheet

HINGE, NOSE = 9.232, 0.009          # the hinge line and the nose's radius
THICK_END = 0.003                   # thickness at the trailing edge
# Roll: operating manual, page 353. It starts when its aileron passes 4 degrees up and only one side opens at a time, so
# each side has its own clip. The ground spoilers are an option (page 341); their angle is an estimate from photo 042.
OPEN = {"INNER": 60, "OUTER": 60, "ROLL": 68}
CLIPS = {"INNER": "SPOILER_GROUND", "OUTER": "SPOILER_GROUND", "ROLL": "SPOILER_ROLL_%s"}
ARMS = (0.08, 0.32, 0.68, 0.92)     # the hinge arms' places along the panel: ASB-328-57-043


def section(x):
    """Top from the trailing edge to the hinge, the round nose, and the underside back to the trailing edge."""
    end = layout.SHROUD_END
    top = [on(x, back, True) for back in (end, 9.42, 9.32, HINGE)]
    centre = on(x, HINGE, True, NOSE)
    nose = [(x, centre[1] + NOSE * math.sin(math.radians(turn)), centre[2] + NOSE * math.cos(math.radians(turn)))
            for turn in (36, 72, 108, 144)]
    bottom = [on(x, back, True, 2 * NOSE + (THICK_END - 2 * NOSE) * (back - HINGE) / (end - HINGE))
              for back in (HINGE, 9.32, 9.42, end)]
    return top, nose, bottom


def panel(sheet, low, high):
    xs = [low] + [x for x in (1.4, 1.9, 2.5, 3.518, 4.127, 4.8, 6.2) if low < x < high] + [high]
    lines = [section(x) for x in xs]
    sheet.loft([line[0] for line in lines], "PAINT_WINGS")
    sheet.loft([line[0][-1:] + line[1] + line[2][:1] for line in lines], "PAINT_WHITE")
    sheet.loft([line[2] for line in lines], "PAINT_WHITE")
    sheet.loft([[line[0][0], line[2][-1]] for line in lines], "PAINT_WHITE")
    for line in (lines[0], lines[-1]):
        sheet.add(line[0] + line[1] + line[2], "PAINT_WHITE")
    for share in ARMS:
        arm(sheet, low + (high - low) * share)


def arm(sheet, x):
    """A stiff arm under the panel that carries it on the hinge; seen when the spoiler is open."""
    outline = [on(x, back, True, depth) for back, depth in
               ((HINGE + 0.004, 0.016), (HINGE + 0.004, 0.024), (9.27, 0.024), (9.36, 0.0125), (9.36, 0.0095))]
    sides = [[(x + out, y, z) for _, y, z in outline] for out in (-0.006, 0.006)]
    sheet.strip(sides[0] + sides[0][:1], sides[1] + sides[1][:1], "PRIMER")
    for side in sides:
        sheet.add(side, "PRIMER")


def make(into):
    for side, letter in ((-1, "L"), (1, "R")):
        for name, (low, high) in layout.SPOILERS.items():
            sheet = Sheet(side)
            panel(sheet, low, high)
            one, other = on(low, HINGE, True, NOSE), on(high, HINGE, True, NOSE)
            along = [b - a for a, b in zip(one, other)]
            size = math.hypot(*along)
            middle = [(a + b) / 2 for a, b in zip(one, other)]
            made = sheet.make("WING_SPOILER_%s_%s" % (name, letter), into, origin=(side * middle[0], *middle[1:]))
            axis = (along[0] / size, side * along[1] / size, side * along[2] / size)
            clip = CLIPS[name] % letter if "%" in CLIPS[name] else CLIPS[name]
            kit.moves(made, clip, [(0, {"turn": (axis, 0)}), (100, {"turn": (axis, -OPEN[name])})])
