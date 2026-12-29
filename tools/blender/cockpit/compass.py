"""The standby compass that hangs from the top of the windscreen's centre post, its correction card and the studs
below it. Photos 035 and 036."""
import math

from mathutils import Vector

from blender import kit
from blender.cockpit import wall
from blender.cockpit.details import DARK, PALE, screw, text
from blender.cockpit.names import LINING
from blender.cockpit.shapes import Solid, frame, place

AT = Vector((0.0, -1.915, 0.424))    # the card's middle: the panels part's layout
SIZE = 0.72                          # against the shapes below: photo 031, bowl 50 mm wide
MARKS = ("N", "3", "6", "E", "12", "15", "S", "21", "24", "W", "30", "33")


def bowl(solid):
    """The black bowl with an open window towards the pilots, the lamp and adjuster below, and its bracket."""
    top = [(0.0, 0.036), (0.016, 0.035), (0.027, 0.029), (0.034, 0.018), (0.0365, 0.012)]
    solid.lathe([(0.0, 0.012)] + top[::-1], "PLASTIC_BLACK", None, 26)
    lower = [(0.0365, -0.012), (0.034, -0.018), (0.027, -0.028), (0.017, -0.034), (0.0165, -0.040), (0.0175, -0.042),
             (0.0175, -0.062), (0.0155, -0.066), (0.0, -0.066)]
    solid.lathe(lower[::-1] + [(0.0, -0.012)], "PLASTIC_BLACK", None, 26)
    for turn in range(20, 161, 10):     # the closed front half of the window band
        a = math.radians(turn)
        solid.box((0.0066, 0.002, 0.026), "PLASTIC_BLACK",
                  place((0.0355 * math.cos(a), 0.0355 * math.sin(a), 0), z=turn + 90), 0)
    solid.box((0.0009, 0.0009, 0.024), "PLASTIC_WHITE", place((0, -0.0350, 0)), 0)
    solid.box((0.030, 0.012, 0.010), "PLASTIC_BLACK", place((0, -0.018, -0.050)), 0.003, 1)
    solid.points = [AT + point * SIZE for point in solid.points]
    root, _ = wall.near((0.0, -1.850, 0.480))
    solid.box((0.040, 0.026, 0.012), "PLASTIC_BLACK", place(root + Vector((0, 0, -0.004)), x=-35), 0.003, 1)
    solid.tube([root, AT + Vector((0, 0.008, 0.024))], [(0.012, 0.006), (0.011, 0.006)], "PLASTIC_BLACK", sides=10)


def card(into):
    """The turning card with its marks, an object of its own so that it can show the heading."""
    solid = Solid()
    solid.lathe([(0, -0.010), (0.0305, -0.010), (0.0315, -0.009), (0.0315, 0.009), (0.0305, 0.010), (0, 0.010)],
                "BLACK", place(), 36)
    for tick in range(72):
        high = 0.0055 if tick % 2 == 0 else 0.0035
        solid.mark(0.0007, high, "PLASTIC_WHITE", place(z=5 * tick) @ place((0, -0.0319, -0.0085 + high / 2), x=90))
    solid.points = [point * SIZE for point in solid.points]
    made = solid.thing("COCKPIT_COMPASS_CARD", into, None, tuple(AT))
    for i, mark in enumerate(MARKS):
        a = math.radians(-90 - 30 * i)    # read from behind: 30 is to the left of north
        out = Vector((math.cos(a), math.sin(a), 0))
        spot = AT + (out * 0.0318 + Vector((0, 0, 0.0035))) * SIZE
        text(into, "COMPASS_%02d" % i, mark, 0.0068 * SIZE, frame(spot, out), "plain", PALE, made)
    kit.moves(made, "COMPASS_CARD", [(25 * i, {"turn": ((0, 0, 1), 90 * i)}) for i in range(4)]
              + [(100, {"turn": ((0, 0, 1), 359.9)})])


def post(into):
    """The yellowed correction card in its frame and the two balls of the eye reference indicator on their
    plate (operating manual 02-03-00: on the post below the compass). The balls stand above the card in the photo of a
    1999 aircraft."""
    here, out = wall.near((0.0, -1.690, 0.322))
    up, solid = (0, -0.8, 0.6), Solid()
    at = frame(here, out, up)
    solid.box((0.052, 0.088, 0.003), "BARE_METAL", at @ place((0, 0, 0.001)), 0.001, 1)
    solid.box((0.046, 0.080, 0.001), "TRIM_LIGHT", at @ place((0, 0, 0.003)), 0)
    text(into, "CORRECTION", "COMPASS\nFOR  STEER\nN\n30\n60\nE\n120\n150", 0.0052, at @ place((0, 0, 0.0036)), "plain",
         DARK)
    here, out = wall.near((0.0, -1.755, 0.372))
    at = frame(here, out, up)
    solid.box((0.058, 0.018, 0.003), LINING, at @ place((0, 0, 0.0015)), 0.0012, 1)
    for x, name in ((-0.016, BALL_LEFT), (0.016, BALL_RIGHT)):
        solid.lathe([(0.0045, 0.003), (0.0045, 0.007), (0.0070, 0.009), (0.0078, 0.0125), (0.0060, 0.017),
                     (0, 0.0190)], name, at @ place((x, 0, 0)), 14)
    for x in (-0.026, 0.026):
        screw(solid, at @ place((x, 0, 0.003)), 0.0022)
    solid.thing("COCKPIT_POST_ITEMS", into, detail=1)


BALL_LEFT, BALL_RIGHT = "PANEL_BLUE", "PLASTIC_WHITE"   # one blue and one white stud: photo 036


def build(into):
    """Compass, card and what is on the post below it."""
    solid = Solid()
    bowl(solid)
    solid.thing("COCKPIT_COMPASS", into)
    card(into)
    post(into)
