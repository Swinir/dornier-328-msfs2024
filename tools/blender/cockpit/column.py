"""The two control columns: straight upright posts from the floor to the wheels, with a stepped boot at the foot.

Photos 031 and 035: 0.10 m wide with round corners, a dark joint under the wheel, a small blue plug box with its
cable on the inner side. The hinge lies just under the floor, so that the post fills its opening at every angle; the
travel (5 degrees forward, 12 back) is an estimate that keeps the wheels clear of the panel and the seat.
"""
import math

from blender import kit
from blender.cockpit import yoke
from blender.cockpit.details import screw
from blender.cockpit.names import YOKE
from blender.cockpit.places import FLOOR, HUB, SIDES
from blender.cockpit.shapes import Solid, place

HINGE = FLOOR - 0.045
FORWARD, BACK = 5.0, 12.0


def section(wide, deep, z, middle=0.0, steps=5):
    """A rounded section of the post."""
    ring, soft = [], min(wide, deep) * 0.30
    for corner in range(4):
        cx = (wide / 2 - soft) * (1 if corner in (0, 3) else -1)
        cy = (deep / 2 - soft) * (1 if corner in (0, 1) else -1)
        for step in range(steps + 1):
            turn = math.pi / 2 * (corner + step / steps)
            ring.append((cx + soft * math.cos(turn), middle + cy + soft * math.sin(turn), z))
    return ring


def post(solid, high):
    """The post, a little wider towards the wheel, its joint and the bearing housing inside the wheel's hub."""
    rows = [(0.048, 0.078, 0.100),      # its foot, hidden by the boot, stays above the wheel well
             (0.10, 0.078, 0.100), (0.50, 0.082, 0.104), (high - 0.006, 0.088, 0.110)]
    solid.loft([section(wide, deep, z) for z, wide, deep in rows], YOKE)
    solid.loft([section(0.080, 0.100, z) for z in (high - 0.006, high)], "BLACK")
    face = place((0, -0.0555, high - 0.045), x=90)       # a plate with two screws: research photo img/fl_31239117140
    solid.box((0.056, 0.044, 0.003), YOKE, face, 0.001, 1)
    for x in (-0.020, 0.020):
        screw(solid, face @ place((x, 0, 0.0014)), 0.0036)
    solid.lathe([(0.040, 0.0), (0.043, 0.002), (0.043, 0.010), (0.040, 0.012)], "CHROME",
                place((0, 0.078, high + 0.058), x=-90), 28)
    solid.loft([section(0.086, 0.106, z) for z in (high, high + 0.028)], YOKE)
    solid.lathe([(0, 0.0), (0.026, 0.0), (0.026, 0.070), (0, 0.070)], "STEEL",
                place((0, 0.045, high + 0.058), x=-90), 16)


def plug(solid, side, high):
    """The headset and microphone box on the inner side with its cable down the post."""
    x = -side * 0.051
    solid.box((0.022, 0.050, 0.070), YOKE, place((x, 0.010, high - 0.105)), 0.006)
    solid.lathe([(0.009, 0), (0.009, 0.010), (0.006, 0.011), (0.006, 0.002)], "STEEL",
                place((x, 0.010, high - 0.143), x=180), 12)
    solid.tube([(x, 0.010, high - 0.150), (x - side * 0.004, 0.015, high - 0.21), (x + side * 0.004, 0.022, 0.40),
                (x + side * 0.004, 0.020, 0.12)], [0.0042] * 4, "BLACK", sides=8)
    solid.lathe([(0, 0), (0.012, 0), (0.012, 0.006), (0, 0.007)], "STEEL", place((x, 0.010, high - 0.068)), 10)


def slider(solid):
    """The rubber apron on the post that closes the boot's slot: an arc about the hinge, so it slides in itself."""
    rings = []
    for step in range(13):
        turn = math.radians(-42 + 7 * step)
        rings.append([(x, r * math.sin(turn), r * math.cos(turn)) for x, r in (
            (-0.045, 0.126), (0.045, 0.126), (0.045, 0.130), (-0.045, 0.130))])
    solid.loft(rings, "RUBBER")


def boot(solid, x, y):
    """The black stepped boot on the floor plate, with a slot for the post's travel."""
    solid.box((0.215, 0.290, 0.008), "BARE_METAL", place((x, y, FLOOR + 0.004)), 0.003, 1)
    rows = []
    for step in range(6):
        grow = 0.070 - 0.011 * step
        z = FLOOR + 0.008 + 0.013 * step
        rows += [section(0.094 + grow, 0.156 + grow * 1.2, z), section(0.100 + grow, 0.164 + grow * 1.2, z + 0.007)]
    rows.append(section(0.094, 0.160, FLOOR + 0.092))
    rows = [[(x + px, y + py, pz) for px, py, pz in ring] for ring in rows]
    solid.loft(rows, "RUBBER", caps=(False, False))


def build(into):
    """Both columns with their wheels. The column carries the pitch (0 = pulled back, as the elevator's clip), the
    wheel on it the roll (0 = left). A click on a column's boot puts the column out of sight and brings it back."""
    for side in SIDES:
        x, y, z = side * HUB[0], HUB[1] + 0.018, HUB[2]
        high = z - yoke.DROP - HINGE - 0.022
        solid, half = Solid(), "L" if side < 0 else "R"
        post(solid, high)
        plug(solid, side, high)
        slider(solid)
        made = solid.thing("COCKPIT_COLUMN_" + half, into, None, (x, y, HINGE), sharp=45)
        kit.moves(made, "CTL_YOKE_PITCH", [(0, {"turn": ((1, 0, 0), BACK)}), (50, {}),
                                           (100, {"turn": ((1, 0, 0), -FORWARD)})])
        yoke.build(into, side, made, (0, -0.018, z - HINGE))
        foot = Solid()
        boot(foot, 0.0, 0.0)
        made = foot.thing("COCKPIT_BOOT_" + half, into, None, (x, y, 0.0))
        kit.moves(made, "CTL_YOKE_HIDE_" + half, [(0, {}), (100, {"slide": (0, 0, -0.003)})])
