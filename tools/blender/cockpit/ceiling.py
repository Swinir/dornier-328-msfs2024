"""The ceiling behind the overhead panel: the blue frame with three air grilles, the moulded lamps, air outlets,
speakers, the notice on the captain's side and the emergency hatch.

Research photos of turboprops (.local/parts/research/photos_inside): img/fr25449_p1420064.jpg for grilles and notice,
img/fl_22167141133.jpg for the lamps, img/fl_55061512428.jpg for the light behind the middle grille.
"""
import bpy
from mathutils import Vector

from blender.cockpit import fit
from blender.cockpit.details import PALE, REDDISH, screw, text
from blender.cockpit.names import BLUE, LINING
from blender.cockpit.places import SIDES
from blender.cockpit.shapes import Solid, frame, place

FRAME_Y, FRAME_Z, FRAME_HALF = (-2.680, -2.852), (0.6536, 0.6840), 0.345   # goes on in the breaker panel's plane
FIELD = 0.2133      # width of one of the three equal fields
SLATS = 11          # in each field, counted in the photo


def grilles(solid):
    """The frame between the ceiling breakers and the hatch: thin slats in three fields. A black space lies behind the
    outer two, a white light behind the middle one. Its length is what the hatch leaves (outside photos)."""
    way = Vector((0, FRAME_Y[1] - FRAME_Y[0], FRAME_Z[1] - FRAME_Z[0]))
    long, middle = way.length, Vector((0, sum(FRAME_Y) / 2, sum(FRAME_Z) / 2))
    at = frame(middle, (0, -way.z, way.y), way)
    high = long - 0.032
    for side in SIDES:
        solid.box((0.025, long, 0.034), BLUE, at @ place((side * (FRAME_HALF - 0.0125), 0, -0.013)), 0.004)
        solid.box((2 * FRAME_HALF - 0.044, 0.018, 0.034), BLUE, at @ place((0, side * (long / 2 - 0.009), -0.013)),
                  0.004)
        solid.box((0.007, high, 0.026), BLUE, at @ place((side * FIELD / 2, 0, -0.012)), 0.001, 1)
        solid.box((0.0028, high, 0.004), BLUE, at @ place((side * FIELD, 0, -0.0045)), 0)
        solid.mark(FIELD, high, "BLACK", at @ place((side * FIELD, 0, -0.026)))
    solid.mark(FIELD, high, "PLASTIC_WHITE", at @ place((0, 0, -0.022)))
    for i in range(SLATS):
        y = high * ((i + 0.5) / SLATS - 0.5)
        for x in (-FIELD, 0, FIELD):
            solid.box((FIELD - 0.005, 0.0032, 0.011), BLUE, at @ place((x, y, -0.010), x=24), 0)


def lamp(solid, side):
    """A bulge moulded into the ceiling, steep in front and running out to the rear, with a black swivel lamp in it."""
    x0, front, long, half, count, across = 0.505, -2.655, 0.235, 0.078, 14, 10
    points, faces = [], []
    for i in range(count + 1):
        share = i / count
        rise = min(1.0, share / 0.16)
        tall = 0.046 * rise * rise * (3 - 2 * rise) * (1 - max(0.0, share - 0.16) / 0.84) ** 1.6
        for j in range(across + 1):
            aside = 2 * j / across - 1
            lift = tall * (1 - aside * aside) ** 1.4 - 0.0012
            points.append(fit.on_roof(side * (x0 + aside * half * (1 - 0.35 * share)), front - long * share,
                                      lift).translation)
    for i in range(count):
        for j in range(across):
            a = i * (across + 1) + j
            faces.append((a, a + 1, a + across + 2, a + across + 1))
    one = (points[1] - points[0]).cross(points[across + 1] - points[0])
    solid.add(points, faces if one.z < 0 else [face[::-1] for face in faces], LINING)
    here = fit.on_roof(side * x0, front - 0.022, 0.018).translation
    at = frame(here, (-side * 0.20, 0.72, -0.66))
    solid.lathe([(0.026, -0.012), (0.026, 0.004), (0.022, 0.007), (0.019, 0.007)], "PLASTIC_BLACK", at, 20)
    solid.lathe([(0.019, 0.0), (0.0185, 0.014), (0.0205, 0.017), (0.0205, 0.024), (0.0185, 0.027), (0.0195, 0.036),
                 (0.0170, 0.039), (0.0145, 0.036)], "PLASTIC_BLACK", at, 20)
    solid.lathe([(0.0146, 0.036), (0.008, 0.0375), (0, 0.038)], "LAMP_GLASS", at, 14)


def outlet_and_speaker(solid, side):
    """For each pilot an air outlet and a speaker, and a grab handle on the wall. Their places are estimates."""
    outlet = fit.on_roof(side * 0.432, -2.955)
    solid.lathe([(0.036, 0), (0.036, 0.004), (0.030, 0.008), (0.025, 0.008)], "PLASTIC_BLACK", outlet, 22)
    ball = outlet @ place((0, 0, 0.002), x=-15, y=20 * side)
    solid.lathe([(0.025, 0), (0.024, 0.010), (0.016, 0.019), (0.0125, 0.0195), (0.011, 0.008), (0, 0.008)],
                "PLASTIC_GREY", ball, 20)
    speaker = fit.on_roof(side * 0.560, -2.972)
    ring = fit.rounded([(-0.055, -0.055), (0.055, -0.055), (0.055, 0.055), (-0.055, 0.055)], 0.012, 3)
    solid.plate(ring, 0.006, LINING, speaker @ place((0, 0, 0.005)), 0.002, 1)
    for i in range(7):
        for j in range(7):
            if (i - 3) ** 2 + (j - 3) ** 2 < 12:
                solid.lathe([(0.0042, 0.0), (0, 0.0)], "BLACK",
                            speaker @ place((0.013 * (i - 3), 0.013 * (j - 3), 0.0053)), 6)
    for x, y in ((-0.045, -0.045), (0.045, -0.045), (0.045, 0.045), (-0.045, 0.045)):
        screw(solid, speaker @ place((x, y, 0.005)))
    handle = [fit.on_wall(y, 0.545, side, lift).translation for y, lift in (
        (-2.920, 0.0), (-2.922, 0.030), (-2.945, 0.045), (-3.000, 0.048), (-3.025, 0.0))]
    solid.tube(handle, [0.0085] * 5, BLUE, sides=10)


def hatch(into):
    """The emergency exit in the roof: 0.494 x 0.522 m (type certificate), its place from outside photos 005 to 015.
    The escape rope is stowed in it (operating manual 07-02-00). Its words lie on the curved panel, not flat."""
    solid = Solid()
    corners = [(-0.247, -2.860, 0.95), (0.247, -2.860, 0.95), (0.247, -3.380, 0.95), (-0.247, -3.380, 0.95)]
    fit.laid(solid, corners, LINING, 0.007, 0.05, 0.05, "BLACK")
    panel = solid.thing("COCKPIT_HATCH", into)
    small = Solid()
    grip = fit.on_roof(0.0, -3.120, 0.007)
    ring = fit.rounded([(-0.080, -0.035), (0.080, -0.035), (0.080, 0.035), (-0.080, 0.035)], 0.018, 4)
    small.plate(ring, 0.006, "BLACK", grip @ place((0, 0, 0.0045)))
    small.tube([grip @ Vector(p) for p in ((-0.058, 0, 0.0), (-0.052, 0, 0.022), (0.052, 0, 0.022), (0.058, 0, 0.0))],
               [0.0075] * 4, "RED", sides=10)
    rope = fit.on_roof(0.140, -3.300, 0.0095)
    small.box((0.150, 0.050, 0.008), "PLASTIC_WHITE", rope @ place((0, 0, -0.002)), 0.0015, 1)
    small.thing("COCKPIT_HATCH_FITTINGS", into)
    text(into, "HATCH", "EMERGENCY EXIT", 0.016, fit.on_roof(0.0, -3.045, 0.007), "red box", REDDISH, onto=panel)
    text(into, "HATCH_PULL", "PULL HANDLE\nPUSH HATCH OUT", 0.009, fit.on_roof(0.0, -3.200, 0.007), "plain", REDDISH,
         onto=panel)
    text(into, "ESCAPE_ROPE", "ESCAPE ROPE", 0.0140, rope @ place((0, 0, 0.0021)), "plain", REDDISH)


def build(into):
    """All of it. The lining must be there already: the notice lies on it."""
    boxes, items = Solid(), Solid()
    grilles(boxes)
    boxes.thing("COCKPIT_CEILING_GRILLES", into)
    for side in SIDES:
        lamp(items, side)
        outlet_and_speaker(items, side)
    items.thing("COCKPIT_ROOF_ITEMS", into)
    hatch(into)
    # letters' tops to the rear, like the overhead panel's
    text(into, "DEICING", "AIRFOIL DEICING SYSTEM\nAUTOMATIC MODE SELECTION\nONLY VIA\nOFF-SWITCH POSITION", 0.0056,
         fit.on_roof(-0.490, -2.500, 0.0) @ place(z=180), "placard", PALE, onto=bpy.data.objects["COCKPIT_LINING"])
