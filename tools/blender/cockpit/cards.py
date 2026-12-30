"""The two paper cards in bronze frames on the window posts (photo 031; fl_31942650973, fl_22788258265) and a pale disc
above them. The speed card's words are our own; its numbers are the type certificate's, read from data/do328-110.json.
The other is the compass's correction card: its places to fill in are lines, since no photo shows the numbers."""
import json
import pathlib

from blender.cockpit import wall
from blender.cockpit.details import DARK, REDDISH, screw, text
from blender.cockpit.shapes import Solid, frame, place

POST = (0.050, -0.057, 0.080)      # the way up along the post between front and side window, right side
CARDS = {"L": (((-0.615, -2.316, 0.351), "COMPASS"), ((-0.666, -2.258, 0.262), "SPEED")),
         "R": (((0.615, -2.316, 0.351), "COMPASS"),)}
DISC = (0.577, -2.357, 0.412)
WIDE, HIGH = 0.057, 0.097          # of the paper that shows
LETTER = 0.0026                    # height of a capital in the tables
ROW = 1.45 * LETTER                # decals.label() sets lines this far apart
LINE_UP = 0.0005                   # just under the letters, or they stand on the lines when seen from below
FACTS = json.loads((pathlib.Path(__file__).resolve().parents[3] / "data" / "do328-110.json").read_text("utf-8"))


def fact(name):
    """A limit as it stands on the card."""
    value = FACTS["values"][name]["value"]
    return "%.2f" % value if value < 1 else "%d" % value


def speeds():
    """The rows of the speed card: what, and how fast in knots or as a Mach number. An empty row parts the groups."""
    return [("VMO", fact("limits.vmo")), ("MMO", fact("limits.mmo")), ("VA", fact("limits.va")), ("", ""),
            ("VFE  FLAPS 12", fact("limits.vfe_flaps_12")), ("FLAPS 20", fact("limits.vfe_flaps_20")),
            ("FLAPS 32", fact("limits.vfe_flaps_32")), ("", ""),
            ("VLO / VLE", "%s / %s" % (fact("limits.vlo"), fact("limits.vle"))), ("", ""),
            ("VRA  BELOW 15000 FT", fact("limits.vra_below_15000ft")),
            ("15000 - 22000 FT", fact("limits.vra_15000_to_22000ft")),
            ("ABOVE 22000 FT", "M " + fact("limits.mra_above_22000ft")), ("", ""),
            ("WIPERS", fact("limits.wiper_speed_max"))]


def table(solid, into, name, at, title, heads, rows, share):
    """A title, the heads of two columns and their rows, with thin lines between. `share` is the first one's width."""
    text(into, name + "_TITLE", title, 0.0034, at @ place((0, HIGH / 2 - 0.0065, 0)), "plain", REDDISH, width=WIDE)
    top, line = HIGH / 2 - 0.0125, WIDE - 0.007
    split = line * (share - 0.5)
    for part, (left, right) in enumerate(((-line / 2, split), (split, line / 2))):
        words = "\n".join([heads[part]] + [row[part] or " " for row in rows])
        middle = top - ROW * (len(rows) + 1) / 2
        text(into, "%s_%d" % (name, part), words, LETTER, at @ place(((left + right) / 2, middle, 0)), "plain", DARK,
             width=right - left - 0.001)
    foot = top - ROW * (len(rows) + 1)
    for i in range(len(rows) + 2):
        solid.mark(line, 0.00025, "BLACK", at @ place((0, top - ROW * i, LINE_UP)))
    for x in (-line / 2, split, line / 2):
        solid.mark(0.00025, top - foot, "BLACK", at @ place((x, (top + foot) / 2, LINE_UP)))


def holder(solid, at, held):
    """The frame: a plate with a raised rim and the paper in it. `held` says on which sides, 1 above and -1 below, a
    small screw holds it: between two frames there is no room for two."""
    solid.box((WIDE + 0.012, HIGH + 0.024, 0.0040), "BRONZE", at @ place((0, 0, -0.0010)), 0.0012, 2)
    for way in (-1, 1):
        beside, over = place((way * (WIDE / 2 + 0.0021), 0, 0.0023)), place((0, way * (HIGH / 2 + 0.0021), 0.0023))
        solid.box((0.0042, HIGH + 0.0084, 0.0046), "BRONZE", at @ beside, 0.0009, 2)
        solid.box((WIDE + 0.0084, 0.0042, 0.0046), "BRONZE", at @ over, 0.0009, 2)
        if way in held:
            screw(solid, at @ place((0, way * (HIGH / 2 + 0.0082), 0.0010)), 0.0021)
    solid.mark(WIDE, HIGH, "TRIM_LIGHT", at @ place((0, 0, 0.0014)))


def build(into):
    """The cards and the discs."""
    solid = Solid()
    points = [str(turn).zfill(3) for turn in range(0, 360, 30)]
    for tag, cards in CARDS.items():
        side = -1 if tag == "L" else 1
        for i, (spot, kind) in enumerate(cards):
            here, out = wall.near(spot)
            at = frame(here + out * 0.0045, out, (side * -POST[0], POST[1], POST[2]))
            holder(solid, at, (1, -1) if len(cards) == 1 else (1 - 2 * i,))
            face, name = at @ place((0, 0, 0.0016)), "CARD_%s_%d" % (tag, i)
            if kind == "SPEED":
                table(solid, into, name, face, "SPEED LIMITS", ("LIMIT", "KIAS / M"), speeds(), 0.68)
            else:
                table(solid, into, name, face, "COMPASS CORRECTION", ("FOR", "STEER"),
                      [(one, "") for one in points], 0.42)
        here, out = wall.near((side * DISC[0], *DISC[1:]))
        solid.lathe([(0.0125, -0.002), (0.0125, 0.003), (0.0105, 0.0045), (0, 0.0050)], "PLASTIC_WHITE",
                    frame(here, out), 32)
    solid.thing("COCKPIT_CARDS", into)
