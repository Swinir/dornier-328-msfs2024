"""Everything on the roof and round the windows' upper edge: the fairing round the overhead panel with its padded hand
rails, and the visors on their bronze rails. What lies behind the panels is in ceiling.py."""
import math

from mathutils import Vector

from blender.cockpit import fit, wall
from blender.cockpit.ceiling import FRAME_HALF, FRAME_Y, FRAME_Z
from blender.cockpit.names import BLUE, LINING
from blender.cockpit.places import SIDES
from blender.cockpit.shapes import Solid, frame, place
from blender.cockpit.soft import smooth_path

# outline of overhead panel and ceiling breaker panel, right half, from the panels part's layout
OVERHEAD = ((0.0, -2.003, 0.456), (0.172, -2.003, 0.456), (0.328, -2.135, 0.502), (0.328, -2.463, 0.615),
            (0.328, -2.665, 0.651), (FRAME_HALF, FRAME_Y[1], FRAME_Z[1]), (0.0, FRAME_Y[1], FRAME_Z[1]))
# The rails begin at the overhead panel's front corner and run on beside breakers and grilles (research photo
# img/fr25449_p1420064.jpg); photo 032 puts the front end at (0.352, -2.113).
VISOR_RAIL = ((0.392, -2.175, 0.505), (0.475, -2.315, 0.492), (0.540, -2.440, 0.497), (0.591, -2.564, 0.491),
              (0.660, -2.830, 0.470))
HAND_RAIL = ((0.360, -2.122, 0.506), (0.364, -2.200, 0.532), (0.370, -2.360, 0.588), (0.376, -2.560, 0.640),
             (0.382, -2.700, 0.668), (0.384, -2.862, 0.696))
RAIL_THICK = 0.0215     # its radius: 6 per cent of the breaker panel's width in that photo


def fairing(solid):
    """The pale sheet between the edge of the overhead panel and the lining above it."""
    line = [(x + (0.004 if x else 0), y, z) for x, y, z in OVERHEAD]
    ring = line + [(-x, y, z) for x, y, z in line[::-1][1:-1]]
    ring = [Vector(point) for point in fit.fine([tuple(point) for point in ring], 0.09)]
    middle = Vector((0, -2.35, 0.55))
    rows = [ring]
    for share in (0.5, 1.0):
        row = []
        for spot in ring:
            away = Vector((spot.x - middle.x, spot.y - middle.y, 0)).normalized()
            reach = 0.055 if spot.y < -2.2 else 0.010     # the windscreen begins just before the panel
            reach = reach if spot.y > FRAME_Y[1] + 0.001 else 0.003    # and the hatch just behind the grilles
            goal, _ = wall.near(spot + away * reach + Vector((0, 0, 0.12)), 0.058)
            row.append(spot.lerp(goal, share))
        rows.append(row)
    solid.loft(rows[::-1], LINING, caps=(False, False))
    inner = [[spot - (spot - middle).normalized() * 0.002 for spot in row] for row in rows]   # seen from the front
    solid.loft(inner, LINING, caps=(False, False))


def hand_rails(solid):
    """A thick padded rail on each side of the overhead panel, from its front corner to the hatch, with round ends."""
    for side in SIDES:
        path = []
        for spot in smooth_path([(side * x, y, z) for x, y, z in HAND_RAIL], 6):
            here, out = wall.near(spot)     # 30 mm at least from the rail's middle to the lining
            path.append(Vector(spot) + out * max(0.0, 0.030 - (Vector(spot) - here).dot(out)))
        thick = [0.010, 0.018] + [RAIL_THICK] * (len(path) - 4) + [0.018, 0.010]
        solid.tube(path, thick, BLUE, sides=14)
        for share in (2, len(path) // 2, len(path) - 3):
            here = Vector(path[share])
            goal, _ = wall.near(here + Vector((side * 0.03, 0, 0.2)), 0.05)
            solid.tube([here, goal], [0.011, 0.014], LINING, sides=10)


def visor_rails(solid):
    """Bronze channels with rivets (research photo img/fl_22167141133.jpg), just above
    the windows."""
    for side in SIDES:
        path = [wall.near((side * x, y, z)) for x, y, z in smooth_path(VISOR_RAIL, 6)]
        for _ in range(12):    # straight over the edge between belt and roof
            path[1:-1] = [((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]).normalized())
                          for a, b, c in zip(path, path[1:], path[2:])]
        front, out = path[0]
        solid.box((0.040, 0.034, 0.030), "PLASTIC_BLACK",
                  frame(front + out * 0.008, out, path[0][0] - path[2][0]), 0.004)
        rings = []
        for i, (here, out) in enumerate(path):
            ahead = (path[min(i + 1, len(path) - 1)][0] - path[max(i - 1, 0)][0]).normalized()
            up = out.cross(ahead) * side
            up = up if up.z > 0 else -up
            line = [(-0.016, -0.004), (-0.016, 0.011), (-0.010, 0.013), (0.010, 0.013), (0.016, 0.011),
                    (0.016, -0.004)]
            ring = [here + up * a + out * b for a, b in line]
            rings.append(ring if side > 0 else ring[::-1])
            if i % 3 == 1:
                solid.lathe([(0.0035, 0), (0.003, 0.0015), (0, 0.002)], "STEEL", frame(here + out * 0.013, out), 8)
        solid.loft(rings, "BRONZE")


def visors(into):
    """The tinted panes, folded back beside the rear part of the side windows."""
    for side in SIDES:
        tag, solid = "L" if side < 0 else "R", Solid()
        here, _ = wall.near((side * 0.660, -2.790, 0.470))
        at = frame(here + Vector((-side * 0.050, 0, -0.085)), (-side, 0.10, 0.10))
        ring = fit.rounded([(-0.135, -0.075), (0.135, -0.075), (0.120, 0.075), (-0.120, 0.075)], 0.022, 4)
        solid.plate(ring, 0.004, "SCREEN_GLASS", at @ place((0, 0, 0.002)), 0.001, 1, back=True)
        made = solid.thing("COCKPIT_VISOR_PANE_" + tag, into)
        made["detail"] = 1
        arm = Solid()
        loop = [at @ Vector((x * 1.01, y * 1.02, 0)) for x, y in ring]
        arm.tube(loop, 0.0035, "PLASTIC_GREY", sides=6, closed=True)
        arm.box((0.030, 0.024, 0.030), "PLASTIC_BLACK", at @ place((0, 0.088, 0)), 0.005)
        arm.tube([at @ Vector((0, 0.095, 0)), here], [0.006, 0.006], "STEEL", sides=8)
        knob = at @ place((side * 0.100, 0.082, 0.004))      # at the front end, a white curve on its face
        arm.lathe([(0.017, 0), (0.017, 0.016), (0.0225, 0.018), (0.0235, 0.021), (0.0235, 0.034), (0.0215, 0.037),
                   (0, 0.037)], "PLASTIC_BLACK", knob, 24)
        bow = [Vector((0.0125 * math.cos(turn), 0.0125 * math.sin(turn), 0.0373)) for turn in
               (math.radians(-60 + 30 * i) for i in range(7))]
        arm.tube([knob @ point for point in bow], [(0.0035, 0.0006)] * 7, "PLASTIC_WHITE", sides=8)
        arm.thing("COCKPIT_VISOR_ARM_" + tag, into)


def build(into):
    """All of it."""
    pale = Solid()
    fairing(pale)
    pale.thing("COCKPIT_OVERHEAD_FAIRING", into, sharp=25)
    rails = Solid()
    hand_rails(rails)
    visor_rails(rails)
    rails.thing("COCKPIT_ROOF_RAILS", into)
    visors(into)
