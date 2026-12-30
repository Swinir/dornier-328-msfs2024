"""What is fixed to the posts and ledges of the side windows, to the wall behind the document hatch and under the
glareshield. From research photos of turboprops (.local/parts/research/photos_inside/img): cards and discs from
fl_31942650973 and fl_22788258265, the perforated panels from fr25449_p1420062, the recess from fl_22390038998."""
from mathutils import Vector

from blender.cockpit import fit, wall
from blender.cockpit.details import DARK, text
from blender.cockpit.names import BLUE, LINING
from blender.cockpit.places import SIDES
from blender.cockpit.shapes import Solid, frame, place

POST = (0.050, -0.057, 0.080)      # the way up along the post between front and side window, right side
CARDS = {"L": ((-0.615, -2.316, 0.351), (-0.666, -2.258, 0.262)), "R": ((0.615, -2.316, 0.351),)}
DISC = (0.577, -2.357, 0.412)
# The plate under the glareshield, right half, as the panels part builds it (glareshield.py, face()): its four corners
# from the bend of the blue face outwards, front edge first, then along the main panel's upper edge.
UNDER = ((0.250, -1.9835, 0.1090), (0.651, -1.9578, 0.0870), (0.590, -1.7450, -0.0017), (0.250, -1.7348, 0.0276))
# It has the colour of the glareshield's face: both pale green in fr25449_p1420062 and fl_22390038998, both blue in
# fl_26707011172. Ours is blue, as in the photo of a 1999 aircraft (owner/dcmhb_cockpit.png).
UNDER_COLOUR = BLUE
RECESS_Y, RECESS_FOOT, RECESS_HALF, RECESS_HIGH = -2.272, -0.318, 0.078, 0.215


def cards(into):
    """Tables in bronze frames: two on the captain's post (photo 031), one on the other, and a pale disc above."""
    solid = Solid()
    for tag, spots in CARDS.items():
        side = -1 if tag == "L" else 1
        up = (side * -POST[0], POST[1], POST[2])
        for i, (spot, title) in enumerate(zip(spots, ("CORRECTION CARD", "SPEED CARD"))):
            here, out = wall.near(spot)
            at = frame(here + out * 0.005, out, up)
            solid.box((0.066, 0.106, 0.009), "BRONZE", at @ place((0, 0, -0.0015)), 0.001, 1)
            solid.box((0.057, 0.097, 0.001), "TRIM_LIGHT", at @ place((0, 0, 0.0032)), 0)
            text(into, "CARD_%s_%d" % (tag, i), title + "\n" + "\n".join(["- - - - - - -"] * 8), 0.0050,
                 at @ place((0, 0, 0.0038)), "plain", DARK, width=0.054)
        here, out = wall.near((side * DISC[0], *DISC[1:]))
        solid.lathe([(0.0125, -0.002), (0.0125, 0.003), (0.0105, 0.0045), (0, 0.0050)], "PLASTIC_WHITE",
                    frame(here, out), 20)
    solid.thing("COCKPIT_CARDS", into)


def ledge_slots(solid, side):
    """A row of narrow air slots in the ledge under the side window."""
    for i in range(26):
        at = fit.on_wall(-2.400 - 0.0085 * i, 0.012, side, 0.0006)
        solid.mark(0.0032, 0.016, "BLACK", at)


def under_glareshield(solid, side):
    """The panel under the glareshield beside the middle, 2 mm below the panels part's plate, with a field of fine
    holes at its inner end; whether air or sound comes out is not known."""
    corners = [Vector((side * x, y, z)) for x, y, z in UNDER]
    out = (corners[1] - corners[0]).cross(corners[3] - corners[0]).normalized()
    out = out if out.z < 0 else -out
    a, b, c, d = (corner + out * 0.0022 for corner in corners)
    points = [p + out * lift for p in (a, b, c, d) for lift in (0.0, 0.0015)]
    top, low = [1, 3, 5, 7], [0, 2, 4, 6]
    faces = [top] + [(low[i], low[(i + 1) % 4], top[(i + 1) % 4], top[i]) for i in range(4)]
    # both sides begin at the same corner: the plate is a little twisted, and is split along one diagonal then
    solid.add(points, [(low[0], *low[:0:-1])] + faces, UNDER_COLOUR)
    along, across = (b - a).normalized(), (d - a).normalized()
    at = frame(a + along * 0.085 + across * 0.135 + out * 0.0019, out, -across)
    for i in range(16):
        for j in range(13):
            x, y = 0.0074 * (i - 7.5) + 0.0037 * (j % 2), 0.0064 * (j - 6)
            if abs(x) + abs(y) * 0.35 < 0.060:
                solid.mark(0.0028, 0.0028, "BLACK", at @ place((x, y, 0), z=45))


def arch(half, high, low):
    """An outline with straight sides and a round top."""
    line = [(half, low), (half, high - half)]
    line += [(half * x, high - half + half * y) for x, y in ((0.92, 0.38), (0.71, 0.71), (0.38, 0.92), (0, 1))]
    return line + [(-x, z) for x, z in line[-2::-1]]


def recess(solid):
    """The arched lid in the captain's side wall behind the document hatch, with a catch at its top and two at the
    foot. What is behind it no photo shows; where it sits along the wall is an estimate."""
    for less, foot, material, lift in ((0.0, 0.0, LINING, 0.0120), (0.013, 0.012, "PANEL_DARK", 0.0126),
                                       (0.0155, 0.0145, LINING, 0.0145)):
        ring = [tuple(fit.on_wall(RECESS_Y + x, RECESS_FOOT + z, -1).translation)
                for x, z in arch(RECESS_HALF - less, RECESS_HIGH - less, foot)]
        fit.laid(solid, ring, material, lift, 0.004, 0.06, material)
    at = fit.on_wall(RECESS_Y, RECESS_FOOT + 0.150, -1, 0.0145)
    solid.box((0.030, 0.052, 0.003), "PLASTIC_GREY", at @ place((0, -0.008, 0.001)), 0.001, 1)
    solid.box((0.017, 0.034, 0.008), "STEEL", at @ place((0, 0.004, 0.005), x=8), 0.0015, 1)
    solid.tube([at @ Vector(p) for p in ((-0.008, -0.014, 0.006), (0, -0.026, 0.012), (0.008, -0.014, 0.006))],
               [0.0014] * 3, "STEEL", sides=6)
    for x in (-0.012, 0.012):
        here = fit.on_wall(RECESS_Y + x, RECESS_FOOT + 0.022, -1, 0.0150)
        solid.box((0.011, 0.020, 0.007), "STEEL", here @ place((0, 0, 0.002)), 0.0015, 1)


def build(into):
    """All of it."""
    cards(into)
    for side in SIDES:
        solid = Solid()
        ledge_slots(solid, side)
        under_glareshield(solid, side)
        if side < 0:
            recess(solid)
        solid.thing("COCKPIT_LEDGES_" + ("L" if side < 0 else "R"), into)
