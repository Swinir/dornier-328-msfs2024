"""Seams, rivet and screw rows, cover rings and sealant on the tail, as decals.

The places on fin and rudder were read off photo 005 on the skin of the left side; 013, 015 and 019 show the same on the
right. The rows on the tailplane follow its spars and brackets and are an estimate: no photo is sharp enough there.
"""
from blender import decals
from blender.tail import shape
from blender.tail.details import on_fin, on_stab
from blender.tail.fin import foot
from blender.tail.rudder import HINGE as RUDDER_HINGE
from blender.tail.shape import between
from blender.tail.tailplane import BOOT_ABOVE, BOOT_BELOW, BRACKETS, HINGE, HORN, SLOT

NEAR = 0.003  # the paths run this far above the skin
SPAR = ((17.15, 0.75), (17.331, 1.183), (17.567, 1.494), (17.956, 2.104), (18.318, 2.609), (18.589, 3.04),
        (18.923, 3.49), (19.196, 3.866), (19.363, 4.10))
# Screwed covers on the fin: corners from the upper rear one on, against the clock in the left view.
COVERS = (((19.95, 3.93), (20.12, 3.85), (19.92, 3.54), (19.78, 3.69)),
          ((19.685, 3.43), (19.84, 3.355), (19.63, 3.054), (19.49, 3.154)),
          ((18.91, 3.094), (19.035, 3.01), (18.885, 2.815), (18.76, 2.915)),
          ((19.22, 2.497), (19.335, 2.375), (19.14, 2.046), (18.965, 2.149)),
          ((18.26, 2.161), (18.43, 2.05), (18.29, 1.867), (18.115, 1.983)),
          ((18.62, 1.553), (18.765, 1.43), (18.57, 1.085), (18.39, 1.154)))
# Rows round the notches of the rudder, above and below its brackets.
PLATES = (((19.86, 3.085), (20.05, 3.045), (19.97, 2.90), (19.875, 2.975)),
          ((19.735, 2.79), (19.89, 2.75), (19.775, 2.48), (19.625, 2.55)),
          ((20.31, 3.972), (20.465, 3.945), (20.42, 3.80), (20.255, 3.815)),
          ((19.115, 1.56), (19.325, 1.53), (19.24, 1.42), (19.125, 1.44)))
RUDDER_ROWS = (((19.225, 1.37), (19.15, 1.13), (19.10, 0.99)), ((19.045, 0.85), (19.0, 0.74)))
DORSAL_SEAMS = (((12.97, 0.95), (12.91, 1.08)), ((15.31, 0.90), (14.99, 1.275)),
                ((16.66, 1.527), (16.689, 1.51), (16.856, 1.428), (17.331, 1.183)))
RIB = ((19.40, 4.055), (20.26, 4.015))      # the uppermost rib under the tailplane
RIBS = (0.93, 1.75, 2.63)                   # tailplane ribs: at the brackets and between them, an estimate
BOOT_JOINTS = (3.88, 4.36)


def ring(corners, cut):
    """The corners of a plate, each cut into two."""
    path = []
    for before, corner, after in zip(corners[-1:] + corners[:-1], corners, corners[1:] + corners[:1]):
        for other in (before, after):
            path.append(tuple(a + (b - a) * cut for a, b in zip(corner, other)))
    return path


def loop(corners, cut):
    """A closed path round a plate with rounded corners."""
    path = ring(ring(corners, cut), 0.25)
    return path + path[:1]


def on_side(path, side):
    return [on_fin(x, height, side, NEAR) for x, height in path]


def fin_rows(into, trees, side, name):
    """One side of the fin and the dorsal fin."""
    skin = trees["TAIL_FIN"]
    rear = [(shape.on_line(shape.RUDDER_GAP, z)[0] - 0.07, z) for z in (1.6, 2.0, 2.7, 3.1, 3.8)]
    for title, path in (("SPAR_FRONT", SPAR), ("SPAR_REAR", rear), ("RIB", RIB)):
        decals.strip("TAIL_FIN_%s_%s" % (title, name), on_side(path, side), "screws", skin, into, 0.05)
    for number, corners in enumerate(COVERS):
        path = on_side(loop(corners, 0.22), side)
        decals.strip("TAIL_FIN_COVER_%d_%s" % (number, name), path, "screws", skin, into, 0.05)
    for number, path in enumerate(DORSAL_SEAMS):
        decals.strip("TAIL_DORSAL_SEAM_%d_%s" % (number, name), on_side(path, side), "seam", skin, into, 0.012)
        beside = [(x + 0.022, height + 0.014) for x, height in path]
        decals.strip("TAIL_DORSAL_ROW_%d_%s" % (number, name), on_side(beside, side), "screws", skin, into, 0.012)
    edge, screws = [], []
    for k in range(43):
        x = 10.9 + 0.18 * k
        _, _, wide, base = foot(x)
        edge.append((side * (wide - 0.009), -x, base + 0.012))  # on the foot, clear of its sharp edge
        if x < 17.0:
            screws.append((side * wide, -x, base + 0.035))
    decals.strip("TAIL_FIN_FOOT_SEALANT_" + name, edge, "sealant", skin, into, 0.06)
    decals.strip("TAIL_DORSAL_FOOT_SCREWS_" + name, screws, "screws", skin, into, 0.06)


def joints(into, trees):
    """The joints of the boots."""
    skin = trees["TAIL_FIN_BOOT"]
    for number, height in enumerate(BOOT_JOINTS):
        lead = shape.fin_lead(height)
        for side, name in ((1, "R"), (-1, "L")):
            path = [on_fin(lead + 0.002 + back, height, side, NEAR) for back in (0.0, 0.01, 0.03, 0.07, 0.12)]
            decals.strip("TAIL_FIN_BOOT_JOINT_%d_%s" % (number, name), path, "seam", skin, into, 0.008)


def rudder_rows(into, trees, rudder, side, name):
    skin = trees["TAIL_RUDDER"]
    for number, corners in enumerate(PLATES):
        path = [(max(x, RUDDER_HINGE.at(height)[0] + 0.012), height) for x, height in loop(corners, 0.12)]
        decals.strip("TAIL_RUDDER_ROW_%d_%s" % (number, name), on_side(path, side), "screws", skin, into, 0.05, rudder)
    for number, places in enumerate(RUDDER_ROWS):
        path = on_side(places, side)
        decals.strip("TAIL_RUDDER_ROW_LOW_%d_%s" % (number, name), path, "screws", skin, into, 0.05, rudder)
    horn = [(shape.on_line(shape.HORN_GAP, z)[0] + 0.165, z) for z in (4.57, 4.70, 4.835)]  # photos 005, 020
    decals.strip("TAIL_RUDDER_HORN_SEAM_" + name, on_side(horn, side), "seam", skin, into, 0.04, rudder)


def root(sign, side):
    """The line where the tailplane meets the fin."""
    path = []
    for k in range(15):
        x, out = 19.30 + 0.075 * k, 0.05
        for _ in range(8):
            out = shape.fin_half(x, shape.LEVEL + side * shape.stab_half(x, out))
        path.append(on_stab(x, out + 0.007, sign, side, NEAR))
    return path


def stabiliser_rows(into, trees, sign, side):
    """One face of one half of the tailplane."""
    name = "%s_%s" % ("UPPER" if side > 0 else "LOWER", "R" if sign > 0 else "L")
    skin = trees["TAIL_STABILISER_R" if sign > 0 else "TAIL_STABILISER_L"]
    boot = BOOT_ABOVE if side > 0 else BOOT_BELOW
    outs = (0.35, 0.9, 1.5, 2.1, 2.7, 3.05)
    front = [on_stab(shape.stab_lead(out) + between(boot, out) + 0.035, out, sign, side, NEAR) for out in outs]
    rear = [on_stab(HINGE.edge(HINGE.at(out))[0] - 0.05, out, sign, side, NEAR) for out in outs]
    decals.strip("TAIL_STABILISER_SPAR_FRONT_" + name, front, "flush", skin, into, 0.1)
    decals.strip("TAIL_STABILISER_SPAR_REAR_" + name, rear, "flush", skin, into, 0.1)
    for number, out in enumerate(RIBS):
        lead = shape.stab_lead(out) + between(boot, out) + 0.05
        path = [on_stab(lead + (SLOT + 0.22 - lead) * k / 5, out, sign, side, NEAR) for k in range(6)]
        decals.strip("TAIL_STABILISER_RIB_%d_%s" % (number, name), path, "flush", skin, into, 0.05)
    lead = shape.stab_lead(HORN) + between(boot, HORN) + 0.01
    tip = [on_stab(lead + (SLOT - 0.01 - lead) * k / 3, HORN, sign, side, NEAR) for k in range(4)]
    decals.strip("TAIL_STABILISER_TIP_SEAM_" + name, tip, "seam", skin, into, 0.04)
    decals.strip("TAIL_STABILISER_ROOT_SEALANT_" + name, root(sign, side), "sealant", skin, into, 0.04)


def elevator_rows(into, trees, elevator, sign, side):
    """The row behind the elevator's nose, between its brackets."""
    half = "R" if sign > 0 else "L"
    name = "%s_%s" % ("UPPER" if side > 0 else "LOWER", half)
    path = [on_stab(HINGE.at(out)[0] + BRACKETS[0][2] + 0.02, out, sign, side, NEAR) for out in (0.52, 1.2, 2.2, 3.1)]
    decals.strip("TAIL_ELEVATOR_ROW_" + name, path, "flush", trees["TAIL_ELEVATOR_" + half], into, 0.1, elevator)


def build(into):
    """All rows. The surfaces must be there already, at rest."""
    things = {thing.name: thing for thing in into.all_objects}
    names = ("TAIL_FIN", "TAIL_FIN_BOOT", "TAIL_RUDDER", "TAIL_STABILISER_L", "TAIL_STABILISER_R", "TAIL_ELEVATOR_L",
             "TAIL_ELEVATOR_R")
    trees = {name: decals.surface(things[name]) for name in names}
    joints(into, trees)
    for sign, name in ((1, "R"), (-1, "L")):
        fin_rows(into, trees, sign, name)
        rudder_rows(into, trees, things["TAIL_RUDDER"], sign, name)
        for side in (1, -1):
            stabiliser_rows(into, trees, sign, side)
            elevator_rows(into, trees, things["TAIL_ELEVATOR_" + name], sign, side)
