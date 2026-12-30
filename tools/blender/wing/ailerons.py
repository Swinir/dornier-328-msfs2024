"""The ailerons with their tabs. The tab hangs on a pivot: the pivot turns it against the aileron as a geared tab does
(clip of the aileron). Only the left tab also turns with the trim (operating manual, page 349)."""
import bpy

from blender import kit
from blender.wing import layout, shape
from blender.wing.layout import on, share_for, spread
from blender.wing.sheet import Sheet

UP, DOWN = 30, 25      # operating manual, page 349
SERVO = 0.5            # tab degrees against each degree of aileron: estimate
TRIM = 15              # degrees each way: estimate
CUT, TAB = layout.AILERON_CUT, layout.TAB_CUT
INNER = (layout.AILERON[0] + layout.GAP, 7.6, layout.TAB[1])
OUTER = (layout.TAB[1], 9.0, 9.265, 9.6, layout.AILERON[1] - layout.GAP)


def shares(x, upper, first, last, count):
    """Skin points between two places given behind the nose; the last may be 1.0 share, the trailing edge."""
    ends = [share_for(x, first, upper), 1.0 if last is None else share_for(x, last, upper)]
    return [shape.surface(x, share, upper) for share in spread(*ends, count)]


def skins(sheet, xs, first, last, count):
    """Both skins over some sections between two places behind the nose."""
    for upper, zone in ((True, "top"), (False, "bottom")):
        sheet.loft([shares(x, upper, first, last(x) if last else None, count) for x in xs], "PAINT_WINGS", zone)


def trailing_edge(sheet, xs):
    sheet.loft([[shape.surface(x, 1.0, True), shape.surface(x, 1.0, False)] for x in xs], "PAINT_WHITE")


def aileron(sheet):
    """Nose and front all along, the full section outside, the hollow for the tab inside."""
    sheet.loft([CUT.nose(x) for x in INNER + OUTER[1:]], "PAINT_WHITE")
    skins(sheet, INNER, CUT.back, TAB.edge, 3)
    sheet.loft([TAB.cove(x) for x in INNER], "PAINT_GREY")
    skins(sheet, OUTER, CUT.back, TAB.edge, 3)
    behind = {x: [shares(x, upper, TAB.edge(x), None, 3) for upper in (True, False)] for x in OUTER}
    for number, zone in enumerate(("top", "bottom")):
        sheet.loft([behind[x][number] for x in OUTER], "PAINT_WINGS", zone)
    trailing_edge(sheet, OUTER)
    split, end = OUTER[0], OUTER[-1]
    sheet.add(TAB.cove(split)[::-1] + behind[split][0] + behind[split][1][::-1], "PAINT_WHITE")
    before = [shares(INNER[0], upper, CUT.back, TAB.edge(INNER[0]), 3) for upper in (True, False)]
    sheet.add(CUT.nose(INNER[0])[::-1] + before[0] + TAB.cove(INNER[0]) + before[1][::-1], "PAINT_WHITE")
    whole = [shares(end, upper, CUT.back, TAB.edge(end), 3) + behind[end][i] for i, upper in enumerate((True, False))]
    sheet.add(CUT.nose(end)[::-1] + whole[0] + whole[1][::-1], "PAINT_WHITE")


def tab(sheet):
    xs = (INNER[0], 7.6, layout.TAB[1] - layout.GAP)
    sheet.loft([TAB.nose(x, 6) for x in xs], "PAINT_WHITE")
    skins(sheet, xs, TAB.back, None, 2)
    trailing_edge(sheet, xs)
    for x in (xs[0], xs[-1]):
        top, bottom = (shares(x, upper, TAB.back, None, 2) for upper in (True, False))
        sheet.add(TAB.nose(x, 6)[::-1] + top + bottom[::-1], "PAINT_WHITE")


def at(cut, side):
    """The middle of a hinge line in the aircraft's axes."""
    x, y, z = cut.point(sum(cut.ends) / 2)
    return side * x, y, z


def make(into):
    for side, letter in ((-1, "L"), (1, "R")):
        clip, sheet = "AILERON_" + letter, Sheet(side)
        aileron(sheet)
        made = sheet.make("WING_AILERON_" + letter, into, origin=at(CUT, side))
        turn = {"turn": (CUT.axis(side), -UP)}, {"turn": (CUT.axis(side), 0)}, {"turn": (CUT.axis(side), DOWN)}
        kit.moves(made, clip, list(zip((0, 50, 100), turn)))
        bpy.context.view_layer.update()
        place = tuple(a - b for a, b in zip(at(TAB, side), at(CUT, side)))
        servo = kit.pivot("WING_AILERON_TAB_SERVO_" + letter, into, made, place)
        axis = TAB.axis(side)
        kit.moves(servo, clip, [(0, {"turn": (axis, UP * SERVO)}), (50, {"turn": (axis, 0)}),
                                (100, {"turn": (axis, -DOWN * SERVO)})])
        bpy.context.view_layer.update()
        sheet = Sheet(side)
        tab(sheet)
        piece = sheet.make("WING_AILERON_TAB_" + letter, into, servo)
        if side < 0:
            kit.moves(piece, "AILERON_TRIM", [(0, {"turn": (axis, TRIM)}), (50, {"turn": (axis, 0)}),
                                              (100, {"turn": (axis, -TRIM)})])
