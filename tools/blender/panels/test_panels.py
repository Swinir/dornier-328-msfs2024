"""The two engine and propeller test panels, left and right of the reversionary panel, each sunk under a hinged cover.

What stands on them: AOM volume 2, PDF pages 323, 772, 977 and 1001. Photos 031 and 035 show the closed covers as
plain blue plates of 108 x 31 mm, lower than the manual's drawing, so the rows stand closer together here. The depth
of the pockets is an estimate: the switches have to fit under the covers.
"""
import math

from blender import kit
from blender.panels import fasteners, paints
from blender.panels.board import LIT, Board, write_down
from blender.panels.kinds import lay_out
from blender.panels.legends import MM
from blender.panels.places import SLOPE
from blender.panels.solids import block, flat, level, loft, prism, rect

DEEP = 0.0170
WIDE, HIGH = 0.1085, 0.0310
MIDDLE, LEVEL = 0.1303, -0.2210             # of a window, from the middle of the slope and from its upper edge
PAGES = "323, 772, 977, 1001"
SHORT = {"length": 10.5, "oval": False, "fine": 1.7, "size": 2.0}
TRIM = [(str(i), -108 + 30 * i) for i in range(8)]      # the figures round the ENG-TRIM selectors
FIGURES = {"places": TRIM, "words": [(11.2 * math.sin(math.radians(turn)), 10.6 * math.cos(math.radians(turn)))
                                     for _, turn in TRIM], "shape": "pointer", "fine": 1.9}
LEFT = [
    ("TEST_NH_OVERSPEED", "toggle", -14, 8.1, {
        **SHORT, "places": ["ENG\nLH", "OFF", "ENG\nRH"], "rest": "OFF", "sideways": True,
        "words": [(-11, 0), None, (11, 0)], "says": "NH OVSP TEST"}),
    ("TEST_TRIM", "push", 28.3, 7.0, {"radius": 3.0, "high": 6, "says": "TRIM TEST"}),
    *[("TEST_FI_" + side, "toggle", u, -5.5, {
        **SHORT, "places": ["PLA<FI", "OFF", "PLA>FI"], "rest": "OFF", "label": side, "at": (0, 7.2),
        "words": [(11.5, -5), (11.5, 0), (11.5, 5)] if side == "LH" else (), "says": "FI TEST " + side})
      for side, u in (("LH", -28.4), ("RH", 2.1))],
    *[("TEST_MADC_%d" % number, "toggle", u, -5.5, {
        **SHORT, "places": ["SSEC DISABLE", "NORM"], "rest": "NORM", "label": str(number), "at": (0, 7.2),
        "says": "MADC %d" % number}) for number, u in ((1, 19.8), (2, 38.0))]]
RIGHT = [
    ("ENGINE_TRIM_LH", "rotary", -37.5, 0.5, {**FIGURES, "label": "LH", "at": (0, -10), "size": 2.0,
                                              "says": "ENG-TRIM LH"}),
    ("ENGINE_TRIM_RH", "rotary", -8.0, 0.5, {**FIGURES, "label": "RH", "at": (0, -10), "size": 2.0,
                                             "says": "ENG-TRIM RH"}),
    ("TEST_TAB_LOCK", "button", 21.8, 6.0, {"wide": 15.0, "says": "TEST TAB LOCK", "legends": [
        ("ACTR", LIT, 2.7, 2.2), ("GO", LIT, -2.7, 2.2)]}),
    ("TEST_AUX_PUMP", "toggle", 21.8, -9.0, {
        **SHORT, "places": ["ENG\nLH", "OFF", "ENG\nRH"], "rest": "OFF", "sideways": True,
        "words": [(-11, 0), None, (11, 0)], "says": "AUX PUMP", "sure": False,
        "note": "AOM 2, PDF page 323 does not show whether it is a toggle or a push switch"})]
WORDS = {"L": (("NH OVSP\nTEST", -39.0, 9.5), ("TRIM TEST", 13.5, 12.0), ("FI\nTEST", -42.0, -3.0), ("MADC", 29, 1.7),
               ("SSEC DISABLE", 29, -13.6)),
         "R": (("ENG-TRIM", -22.5, -13.2), ("TEST\nTAB\nLOCK", 38.5, 7.5), ("AUX PUMP", 42.0, -2.8))}


def window(way):
    """The outline of the pocket on one side, on the slope."""
    return [(x + way * MIDDLE, y + LEVEL) for x, y in rect(WIDE, HIGH)]


def plate(half):
    """The slope's blue plate, whose right edge is `half`, with a window for each pocket."""
    top, low = LEVEL + HIGH / 2, LEVEL - HIGH / 2
    inner, outer = MIDDLE - WIDE / 2, MIDDLE + WIDE / 2
    end = min(v for _, v in half)

    def across(v):
        """Half the plate's width at a height on it."""
        for (one, below), (other, above) in zip(half, half[1:]):
            if below <= v <= above:
                return one + (other - one) * (v - below) / (above - below)
        raise ValueError("the plate does not reach that far")
    upper = [(across(top), top)] + [(u, v) for u, v in half if v > top]
    solid = prism(upper + [(-u, v) for u, v in reversed(upper)], -0.012, 0.0, paints.BLUE, 0.0010)
    solid = solid + flat([(inner, end), (inner, top), (-inner, top), (-inner, end)], 0.0, paints.BLUE)
    for way in (-1, 1):
        side = [(outer, low), (across(low), low), (across(top), top), (outer, top)]
        foot = [(inner, end), (across(end), end), (across(low), low), (inner, low)]
        for outline in (side, foot):
            solid = solid + flat([(way * u, v) for u, v in outline][::way], 0.0, paints.BLUE)
    return solid


def build(into):
    """Both pockets with their panels and covers."""
    for side, way, table in (("L", -1, LEFT), ("R", 1, RIGHT)):
        walls = Board("PANELS_TEST_POCKET_" + side, SLOPE, into)
        walls.fix(loft([level(window(way), 0.0), level(window(way), -DEEP)], paints.BLUE, cap=False))
        walls.fix(flat(window(way), -DEEP, paints.DARK))
        walls.finish()
        board = Board("PANELS_TEST_" + side, SLOPE.moved(way * MIDDLE, LEVEL, -DEEP), into)
        lay_out(board, table, PAGES)
        for words, u, v in WORDS[side]:
            board.text(words, u * MM, v * MM, 0.0019)
        for v in (-12, 12):
            board.fix(fasteners.screw(0.0018), -way * 0.0505, v * MM, small=True)
        board.finish()
        cover(side, way, into)


def cover(side, way, into):
    """The blue cover, hinged at its upper edge, with a quarter-turn fastener in each lower corner."""
    board = Board("PANELS_TEST_COVER_" + side, SLOPE, into)
    solid = block(WIDE - 0.0010, HIGH - 0.0010, 0.0004, 0.0020, paints.BLUE, 0.0005, 0.0, True).moved(0, -HIGH / 2)
    for u in (-1, 1):
        solid = solid + fasteners.dzus(rim=paints.BLUE).moved(u * (WIDE / 2 - 0.0070), -HIGH + 0.0070, 0.0020)
    made = board.thing("PANELS_TEST_COVER_" + side, solid, way * MIDDLE, LEVEL + HIGH / 2)
    clip = "CTL_TEST_COVER_" + side
    kit.moves(made, clip, [[0, {}], [100, {"turn": ((1, 0, 0), -95)}]])
    write_down(clip, made, "guard", "cover of the engine and propeller test panel", {"CLOSED": 0, "OPEN": 100},
               note="AOM 2, PDF page " + PAGES)
