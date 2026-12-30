"""The texts on the gear doors and small labels on the legs.

The door texts are read off photos of a C-146A; white civil aircraft carry the same blocks at the same places. The
pressures on the main door belong to that aircraft's larger tyre, so ours leaves them out. The labels on the legs are
generic: no photo lets one read them.
"""
import numpy as np

from blender import decals
from blender.gear import nose_body, skin
from blender.gear.main_body import near, on_leg
from blender.gear.main_body import OUT as MAIN_OUT
from blender.gear.main_doors import EDGE, FRONT, arch_line, lower_open
from blender.gear.nose_body import FORE, UP
from blender.gear.sizes import NOSE_DOOR_HALF, at

RED = (0.55, 0.02, 0.02)
NITROGEN = "FOR %s INFLATION\nUSE DRY NITROGEN ONLY\n\nPRESSURE FOR %s "
MAIN_TYRE_TEXT = NITROGEN % ("TIRE", "TIRE") + "24 x 7.7 14PR"
NOSE_TYRE_TEXT = NITROGEN % ("TIRE", "TYRE") + ("19.5 x 6.75-8 10PR\nA/C JACKED 4.4 \u00b1 0.15 bar (64 \u00b1 2 psi)\n"
                                               "A/C ON GROUND 4.5 \u00b1 0.15 bar (65 \u00b1 2 psi)")
JACKING_TEXT = ("UNLOAD BAGGAGE COMPARTMENT\nPRIOR TO JACKING\nSIMULTANEOUS JACKING OF\nBOTH MAIN LANDING GEARS\n"
                "PROHIBITED")


def main_marks(side, body, into):
    tag, flip = ("_R", 1) if side > 0 else ("_L", -1)

    def mirrored(point):
        return point[0] * flip, point[1], point[2]

    for name, text, height, place, out, style, colour in (
            ("DATA", "MAIN GEAR LEG\nP/N  SEE LOG CARD\nINSPECT DAILY", 0.0045, on_leg(-0.06, 0.45, 0.06), MAIN_OUT,
             "placard", (0.8, 0.8, 0.8)),
            ("FLUID", "HYDRAULIC FLUID\nMIL-H-5606", 0.0050, on_leg(-0.03, 0.225, 0.07), MAIN_OUT, "red box", RED),
            ("LOCK", "GROUND LOCK PIN", 0.0060, near(0.0, 0.075, 0.140), (0, 1, 0), "boxed", RED)):
        decals.label("GEAR_MAIN_LABEL_%s%s" % (name, tag), text, height, mirrored(place), mirrored(out), (0, 0, 1),
                     body,
                     into, colour=colour, style=style, parent=body)


def nose_marks(body, collar, into):
    leg = nose_body.leg
    for name, text, height, place, out, onto, style, colour in (
            ("DATA", "NOSE GEAR LEG\nP/N  SEE LOG CARD", 0.0045, leg(0, 0.060, 0.60), FORE, body, "placard",
             (0.8, 0.8, 0.8)),
            ("ZERO", "0", 0.0070, leg(0, 0.060, 0.262), FORE, collar, "plain", RED)):
        decals.label("GEAR_NOSE_LABEL_" + name, text, height, tuple(place), tuple(out), tuple(UP), onto, into,
                     colour=colour, style=style, parent=onto)


def _on_door(name, text, height, y, run, moved, side, door, into):
    """A text on a door's outside, its lines along the aircraft, their tops to the hinge. `moved` takes places from
    the closed door to the parked one."""
    here, higher = (at(place[0], y, place[1]) for place in (skin.place(y, run), skin.place(y, run - 0.01)))
    out = np.cross(higher - here, (0.0, 1.0, 0.0))
    out = out if out[2] < 0 else -out
    here, higher, out = moved([here, higher, here + out]) * (side, 1, 1)
    decals.label(name, text, height, tuple(here), tuple(out - here), tuple(higher - here), door, into, parent=door)


def main_door_marks(side, tag, door, hole, into):
    def moved(points):
        return lower_open(hole.doors, points)

    line = moved(arch_line(hole, EDGE, 21)) * (side, 1, 1)
    decals.strip("GEAR_MAIN_DOOR_EDGE" + tag, [tuple(place) for place in line], "seam", door, into, parent=door)
    top = skin.at_width(hole.forward, hole.wheel + hole.radius)
    _on_door("GEAR_MAIN_LABEL_TYRE" + tag, MAIN_TYRE_TEXT, 0.0095, hole.forward, top - EDGE - 0.050, moved, side, door,
             into)
    y = FRONT - 0.130
    seam, low = hole.seam_run(y), hole.low_run(y)
    _on_door("GEAR_MAIN_LABEL_JACKING" + tag, JACKING_TEXT, 0.0095, y, seam + (low - seam) * 0.68, moved, side, door,
             into)


def nose_door_marks(side, tag, rear, into):
    y = rear.front + (rear.rear - rear.front) * 0.58
    hinge, edge = skin.at_width(y, NOSE_DOOR_HALF), skin.at_width(y, 0.0)
    _on_door("GEAR_NOSE_LABEL_TYRE" + tag, NOSE_TYRE_TEXT, 0.0068, y, hinge + (edge - hinge) * 0.60,
             lambda points: rear.turned(points, rear.rest), side, rear.door.made, into)
