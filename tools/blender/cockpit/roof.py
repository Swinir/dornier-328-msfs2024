"""Everything on the roof and round the windows' upper edge: the fairing round the overhead panel with its padded hand
rails, the visors on their black rails, the standby compass, grab handles, reading lamps, air outlets, speakers and
the emergency hatch. Rails and hand rails were measured in photo 032 through its camera."""
from mathutils import Vector

from blender.cockpit import fit, wall
from blender.cockpit.details import REDDISH, screw, text
from blender.cockpit.names import BLUE, LINING
from blender.cockpit.places import SIDES
from blender.cockpit.shapes import Solid, frame, place
from blender.cockpit.soft import smooth_path

# outline of overhead panel and ceiling breaker panel, right half, from the panels part's layout
OVERHEAD = ((0.0, -2.003, 0.456), (0.172, -2.003, 0.456), (0.328, -2.135, 0.502), (0.328, -2.463, 0.615),
            (0.328, -2.665, 0.651), (0.0, -2.665, 0.651))
# photo 031 shows its front end here; in the jet of photo 032 it starts further forward, at (0.352, -2.113)
VISOR_RAIL = ((0.475, -2.315, 0.492), (0.540, -2.440, 0.497), (0.591, -2.564, 0.491), (0.660, -2.830, 0.470))
HAND_RAIL = ((0.382, -2.300, 0.570), (0.392, -2.360, 0.592), (0.400, -2.560, 0.632),
             (0.398, -2.700, 0.652))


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
            goal, _ = wall.near(spot + away * reach + Vector((0, 0, 0.12)), 0.058)
            row.append(spot.lerp(goal, share))
        rows.append(row)
    solid.loft(rows[::-1], LINING, caps=(False, False))
    inner = [[spot - (spot - middle).normalized() * 0.002 for spot in row] for row in rows]   # seen from the front
    solid.loft(inner, LINING, caps=(False, False))


def hand_rails(solid):
    """A thick padded rail on each side of the overhead panel, on two posts, with round ends."""
    for side in SIDES:
        path = []
        for spot in smooth_path([(side * x, y, z) for x, y, z in HAND_RAIL], 6):
            here, out = wall.near(spot)     # 38 mm of room at least between the rail's middle and the lining
            path.append(Vector(spot) + out * max(0.0, 0.038 - (Vector(spot) - here).dot(out)))
        thick = [0.012, 0.022] + [0.027] * (len(path) - 4) + [0.022, 0.012]
        solid.tube(path, thick, BLUE, sides=14)
        for share in (2, len(path) // 2, len(path) - 3):
            here = Vector(path[share])
            goal, _ = wall.near(here + Vector((side * 0.03, 0, 0.2)), 0.05)
            solid.tube([here, goal], [0.011, 0.014], LINING, sides=10)


def visor_rails(solid):
    """Black channels with a bright lip and studs, just above the windows, and the visor hanging at the rear end."""
    for side in SIDES:
        path = [wall.near((side * x, y, z)) for x, y, z in smooth_path(VISOR_RAIL, 6)]
        for _ in range(12):    # straight over the edge between belt and roof
            path[1:-1] = [((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]).normalized())
                          for a, b, c in zip(path, path[1:], path[2:])]
        front, out = path[0]
        solid.box((0.040, 0.034, 0.030), "PLASTIC_BLACK",
                  frame(front + out * 0.008, out, path[0][0] - path[2][0]), 0.004)
        rings, bright = [], []
        for i, (here, out) in enumerate(path):
            ahead = (path[min(i + 1, len(path) - 1)][0] - path[max(i - 1, 0)][0]).normalized()
            up = out.cross(ahead) * side
            up = up if up.z > 0 else -up
            line = [(-0.016, -0.004), (-0.016, 0.011), (-0.010, 0.013), (0.010, 0.013), (0.016, 0.011),
                    (0.016, -0.004)]
            ring = [here + up * a + out * b for a, b in line]
            thin = [here + up * a + out * b for a, b in ((-0.019, 0.004), (-0.019, 0.015), (-0.016, 0.015),
                                                         (-0.016, 0.004))]
            rings.append(ring if side > 0 else ring[::-1])
            bright.append(thin if side > 0 else thin[::-1])
            if i % 3 == 1:
                solid.lathe([(0.0035, 0), (0.003, 0.0015), (0, 0.002)], "STEEL", frame(here + out * 0.013, out), 8)
        solid.loft(rings, "PLASTIC_BLACK")
        solid.loft(bright, "BARE_METAL")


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
        arm.lathe([(0.013, 0), (0.014, 0.004), (0.014, 0.012), (0.011, 0.015), (0, 0.015)], "PLASTIC_BLACK",
                  at @ place((0, 0.088, 0.015)), 16)
        arm.thing("COCKPIT_VISOR_ARM_" + tag, into)


def ceiling_items(solid):
    """Behind the panels, for each pilot: a reading lamp, an air outlet and a speaker. Their places are estimates."""
    for side in SIDES:
        lamp = fit.on_roof(side * 0.330, -2.830)
        solid.lathe([(0.034, 0), (0.034, 0.006), (0.028, 0.010), (0.024, 0.010)], "PLASTIC_GREY", lamp, 22)
        ball = lamp @ place((0, 0, 0.006), x=18, y=12 * side)
        solid.lathe([(0.024, 0), (0.023, 0.012), (0.017, 0.022), (0.015, 0.022), (0.013, 0.014)], "PLASTIC_BLACK",
                    ball, 20)
        solid.lathe([(0.0135, 0.014), (0.007, 0.017), (0, 0.018)], "LAMP_GLASS", ball, 14)
        outlet = fit.on_roof(side * 0.450, -2.860)
        solid.lathe([(0.036, 0), (0.036, 0.004), (0.030, 0.008), (0.025, 0.008)], "PLASTIC_BLACK", outlet, 22)
        ball = outlet @ place((0, 0, 0.002), x=-15, y=20 * side)
        solid.lathe([(0.025, 0), (0.024, 0.010), (0.016, 0.019), (0.0125, 0.0195), (0.011, 0.008), (0, 0.008)],
                    "PLASTIC_GREY", ball, 20)
        speaker = fit.on_roof(side * 0.560, -2.960)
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
            (-2.920, 0.0), (-2.922, 0.030), (-2.945, 0.045), (-3.000, 0.048), (-3.010, 0.0))][:4]
        end = fit.on_wall(-3.025, 0.545, side, 0.0).translation
        solid.tube(handle + [end], [0.0085] * 5, BLUE, sides=10)


def hatch(solid, into):
    """The emergency exit in the roof: 0.494 x 0.522 m (type certificate), its place from outside photos 005 to 015.
    The escape rope is stowed in it (operating manual 07-02-00)."""
    corners = [(-0.247, -2.860, 0.95), (0.247, -2.860, 0.95), (0.247, -3.380, 0.95), (-0.247, -3.380, 0.95)]
    fit.laid(solid, corners, LINING, 0.007, 0.05, 0.09, "BLACK")
    grip = fit.on_roof(0.0, -3.120, 0.007)
    ring = fit.rounded([(-0.080, -0.035), (0.080, -0.035), (0.080, 0.035), (-0.080, 0.035)], 0.018, 4)
    solid.plate(ring, 0.003, "BLACK", grip @ place((0, 0, 0.002)))
    solid.tube([grip @ Vector(p) for p in ((-0.058, 0, 0.0), (-0.052, 0, 0.022), (0.052, 0, 0.022), (0.058, 0, 0.0))],
               [0.0075] * 4, "RED", sides=10)
    text(into, "HATCH", "EMERGENCY EXIT", 0.016, fit.on_roof(0.0, -3.045, 0.0085), "red box", REDDISH)
    text(into, "HATCH_PULL", "PULL HANDLE\nPUSH HATCH OUT", 0.009, fit.on_roof(0.0, -3.200, 0.0085), "plain", REDDISH)
    rope = fit.on_roof(0.150, -3.290, 0.0075)
    solid.box((0.120, 0.060, 0.004), "PLASTIC_GREY", rope, 0.0015, 1)
    text(into, "ESCAPE_ROPE", "ESCAPE ROPE", 0.009, rope @ place((0, 0, 0.0024)), "plain", REDDISH)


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
    items = Solid()
    ceiling_items(items)
    hatch(items, into)
    items.thing("COCKPIT_ROOF_ITEMS", into)
