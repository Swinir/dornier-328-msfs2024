"""Small things on the wing: vortex generators, static dischargers, fuel caps, vents, drains, aileron hinge covers and
the rods of the tabs. Places were measured in photos and are good to about 0.1 m; sizes are estimates."""
import math

import bpy

from blender.wing import layout, shape
from blender.wing.layout import on
from blender.wing.sheet import Sheet

# Vortex generators, one row on each wing, even about the nacelle: from here outwards by 7 wide, 9 narrow and 7 wide
# steps. On each wing the 16 furthest to the aircraft's left are turned one way and the other 8 the other way: from
# behind on the right, photo 097 shows only those 16. The left wing's second group is proven (photo of a C-146A, 013);
# the count, the turn and the whole second group of the right wing are estimates.
GENERATOR_START, GENERATOR_STEPS = 2.07, (0.137,) * 7 + (0.109,) * 9 + (0.137,) * 7
GENERATORS_LEFTWARD = 16
GENERATOR_BACK = 9.16                                # the plates' middle: three solved cameras, +-0.07 m
GENERATOR_LONG, GENERATOR_HIGH = 0.062, 0.021        # photo 013
GENERATOR_SHAPE = ((0, 0), (1, 0), (0.97, 0.55), (0.80, 0.90), (0.55, 1), (0.27, 0.86), (0.07, 0.45))  # D-CTOB
GENERATOR_TURN = 0.27                                # how far out of the flow, as a slope: estimate
CAP = (1.80, 8.50)        # gravity fuel cap: 1.75 to 1.90 in two photos (097, D-CTOB); 2.10 in the manual, page 72
# The refuelling lid under the right wing: across, and metres from the leading edge along the skin. It lies in the rear
# part of the dark band, whose own rear edge is at 0.24 (photos of C-146A, the lid's length to 0.03 m)
LID = ((6.37, 6.73), (0.030, 0.225))
LATCHES = (6.42, 6.67)
SEAMS = (6.78, 9.18)      # joints between the boots: photos 013 and 015
SCREW_ROW, SCREW_STEP = 0.027, 0.04               # their screws: to both sides of the joint, and apart (same photos)
DRAINS = ((5.35, 8.62), (5.80, 8.80), (6.96, 8.65), (7.94, 8.70))  # underneath: photo 090
VENT = (5.20, 9.10)                               # the dark hole in front of the flap: photo 090
BRIDGES = (7.11, 7.42, 7.80, 9.20, 9.60)          # covers over the aileron's gap: photo 097
BRACKETS = (6.88, 7.40, 9.40)                     # hinge fairings under it: photo 043, the last an estimate
WICKS_AILERON, WICKS_TIP = (9.12, 9.75), (10.20,)  # photo 043; four with the one at the light, as D-CDAX has
RODS = (6.98, 7.55)                               # the tab's rods: photo 090


def plate(sheet, corners, thick, material):
    """A flat plate standing on the skin: its corners in one plane, `thick` across x."""
    sides = [[(x + out, y, z) for x, y, z in corners] for out in (-thick / 2, thick / 2)]
    sheet.strip(sides[0] + sides[0][:1], sides[1] + sides[1][:1], material)
    for side in sides:
        sheet.add(side, material)


def generators(sheet, side):
    """The row of small plates with round tops in front of the spoilers."""
    count = len(GENERATOR_STEPS) + 1
    for i in range(count):
        x = GENERATOR_START + sum(GENERATOR_STEPS[:i])
        from_left = i if side > 0 else count - 1 - i
        turn = GENERATOR_TURN * side * (-1 if from_left < GENERATORS_LEFTWARD else 1)
        corners = []
        for along, high in GENERATOR_SHAPE:
            behind = (along - 0.5) * GENERATOR_LONG
            place = on(x, GENERATOR_BACK + behind, True, 0.001 - high * GENERATOR_HIGH)
            corners.append((x + turn * behind, *place[1:]))
        plate(sheet, corners, 0.0016, "PAINT_WHITE")


def round_nose(x, upper, distances):
    """The shares of the chord that lie so many metres from the leading edge, measured along the skin."""
    found, share, gone, last = [], 0.0, 0.0, shape.surface(x, 0.0, upper)
    for distance in distances:
        while gone < distance:
            share += 0.0004
            place = shape.surface(x, share, upper)
            gone, last = gone + math.dist(place, last), place
        found.append(share)
    return found


def latches(sheet):
    """The two latches at the rear corners of the refuelling lid."""
    for x in LATCHES:
        for down, radius, material in ((LID[1][1] - 0.028, 0.014, "BARE_METAL"), (LID[1][1] - 0.050, 0.010, "STEEL")):
            share = round_nose(x, False, [down])[0]
            place, facing = shape.surface(x, share, False), shape.facing(x, share, False)
            foot, head = ([a + b * high for a, b in zip(place, facing)] for high in (0.0002, 0.0032))
            rod(sheet, foot, head, (radius, radius * 0.9), material, 12)


def screws(sheet, x):
    """Two short rows of light screw heads in the joint of two boots, round the leading edge."""
    for out in (-SCREW_ROW, SCREW_ROW):
        for upper, count in ((True, 5), (False, 2)):
            for share in round_nose(x + out, upper, [SCREW_STEP * (i + 0.5) for i in range(count)]):
                place, facing = shape.surface(x + out, share, upper), shape.facing(x + out, share, upper)
                foot, head = ([a + b * high for a, b in zip(place, facing)] for high in (0.0002, 0.0028))
                rod(sheet, foot, head, (0.0058, 0.0040), "BARE_METAL")


def disc(sheet, x, back, upper, size, rise, material, sides=16):
    """A round or oval plate on the skin, `rise` high, with a sloping rim; `size` is half its width and length."""
    rings = []
    for share, high in ((1.0, -0.001), (0.96, rise)):
        ring = []
        for i in range(sides):
            turn = math.tau * i / sides
            ring.append(on(x + size[0] * share * math.cos(turn), back + size[1] * share * math.sin(turn), upper, -high))
        rings.append(ring)
    sheet.strip(rings[0] + rings[0][:1], rings[1] + rings[1][:1], material)
    sheet.add(rings[1], material)


def rod(sheet, one, other, thick, material, sides=6):
    """A round bar between two points."""
    along = [b - a for a, b in zip(one, other)]
    size = math.hypot(*along)
    along = [part / size for part in along]
    side = (1, 0, 0) if abs(along[0]) < 0.9 else (0, 1, 0)
    first = _cross(along, side)
    size = math.hypot(*first)
    first = [part / size for part in first]
    second, ends = _cross(along, first), []
    for point, radius in ((one, thick[0]), (other, thick[1])):
        ends.append([tuple(point[k] + radius * (math.cos(math.tau * i / sides) * first[k]
                                                + math.sin(math.tau * i / sides) * second[k]) for k in range(3))
                     for i in range(sides)])
    sheet.strip(ends[0] + ends[0][:1], ends[1] + ends[1][:1], material)
    for end in ends:
        sheet.add(end, material)


def _cross(a, b):
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]


def wick(sheet, x):
    """A static discharger on the trailing edge: a holder on the top and a thin black rod."""
    end = shape.surface(x, 1.0, True)
    plate(sheet, [on(x, -end[1] - back, True, 0.001 - rise) for back, rise in
                  ((0.045, 0.0), (0.004, 0.0), (0.004, 0.009), (0.035, 0.007))], 0.009, "BARE_METAL")
    rod(sheet, (x, end[1] + 0.012, end[2] + 0.006), (x, end[1] - 0.125, end[2] + 0.010), (0.0035, 0.0016), "BLACK")


def bridge(sheet, x):
    """A cover over the gap in front of the aileron, fixed to the wing; it ends where the raised aileron passes it."""
    cut, rows = layout.AILERON_CUT, []
    for back in (cut.edge(x) - 0.03, cut.edge(x), cut.back - 0.3 * cut.radius(x, 0)):
        rows.append([on(x + out, back, True, -high) for out, high in
                     ((-0.032, 0.0008), (-0.028, 0.004), (0.028, 0.004), (0.032, 0.0008))])
    sheet.loft(rows, "PAINT_WHITE")
    sheet.loft([[row[0], row[-1]] for row in rows], "PAINT_WHITE")
    for row in (rows[0], rows[-1]):
        sheet.add(row, "PAINT_WHITE")


def bracket(sheet, x):
    """The small fairing round an aileron hinge under the wing."""
    outline = [on(x, back, False, 0.004 - depth) for back, depth in
               ((9.20, 0.0), (9.23, 0.030), (9.27, 0.052), (9.33, 0.058), (9.355, 0.045), (9.36, 0.0))]
    plate(sheet, outline, 0.045, "PAINT_WHITE")


def on_aileron(into, side, letter):
    """What moves with the aileron: two dischargers and the rods to the tab's horns."""
    parent = bpy.data.objects["WING_AILERON_" + letter]
    sheet = Sheet(side)
    for x in WICKS_AILERON:
        wick(sheet, x)
    for x in RODS:
        front, rear = on(x, 9.35, False, -0.022), on(x, 9.665, False, -0.030)
        rod(sheet, front, rear, (0.005, 0.005), "STEEL")
        plate(sheet, [on(x, 9.335, False, 0.003), front, on(x, 9.37, False, 0.003)], 0.012, "PRIMER")
    made = sheet.make("WING_AILERON_DETAILS_" + letter, into, parent)
    made["detail"] = 1
    sheet, tab = Sheet(side), bpy.data.objects["WING_AILERON_TAB_" + letter]
    for x in RODS:
        plate(sheet, [on(x, back, False, 0.003 - depth) for back, depth in
                      ((9.645, 0.0), (9.655, 0.036), (9.675, 0.036), (9.70, 0.0))], 0.006, "PAINT_WHITE")
    sheet.make("WING_AILERON_TAB_HORNS_" + letter, into, tab)["detail"] = 1


def make(into):
    for side, letter in ((-1, "L"), (1, "R")):
        sheet = Sheet(side)
        generators(sheet, side)
        for x in WICKS_TIP:
            wick(sheet, x)
        end = shape.surface(10.46, 1.0)[2]
        rod(sheet, (10.466, -9.63, end + 0.004), (10.484, -9.78, end + 0.022), (0.0035, 0.0016), "BLACK")
        x, back = CAP
        disc(sheet, x, back, True, (0.085, 0.085), 0.0015, "PAINT_WHITE", 24)
        disc(sheet, x, back, True, (0.072, 0.072), 0.0023, "RED", 24)  # red: D-CTOB
        plate(sheet, [on(x, back + along, True, 0.001 - rise) for along, rise in
                      ((-0.035, 0.0), (-0.035, 0.005), (0.035, 0.005), (0.035, 0.0))], 0.012, "BARE_METAL")
        for x in SEAMS:
            screws(sheet, x)
        if side > 0:
            latches(sheet)
        for x, back in DRAINS:
            disc(sheet, x, back, False, (0.024, 0.024), 0.002, "BARE_METAL")
            disc(sheet, x, back, False, (0.011, 0.011), 0.004, "BLACK", 10)
        disc(sheet, *VENT, False, (0.026, 0.045), 0.003, "PAINT_WHITE", 20)
        disc(sheet, *VENT, False, (0.018, 0.036), 0.0036, "BLACK", 20)
        for x in BRIDGES:
            bridge(sheet, x)
        for x in BRACKETS:
            bracket(sheet, x)
        sheet.make("WING_DETAILS_" + letter, into)["detail"] = 1
        on_aileron(into, side, letter)
