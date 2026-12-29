"""Small labels and red marks on the legs. The texts are generic ones for such places, not read off an aircraft."""
from blender import decals
from blender.gear import nose_body
from blender.gear.main_body import near, on_leg
from blender.gear.main_body import OUT as MAIN_OUT
from blender.gear.nose_body import FORE, UP

RED = (0.55, 0.02, 0.02)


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
            ("TOWING", "MAX STEERING 60\nDISCONNECT BEFORE TOWING", 0.0055, leg(0, 0.080, 0.50), FORE, body, "red box",
             RED),
            ("DATA", "NOSE GEAR LEG\nP/N  SEE LOG CARD", 0.0045, leg(0, 0.060, 0.60), FORE, body, "placard",
             (0.8, 0.8, 0.8)),
            ("ZERO", "0", 0.0070, leg(0, 0.060, 0.262), FORE, collar, "plain", RED)):
        decals.label("GEAR_NOSE_LABEL_" + name, text, height, tuple(place), tuple(out), tuple(UP), onto, into,
                     colour=colour, style=style, parent=onto)
