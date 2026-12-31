"""What is fixed to the side walls and the window belt: the document hatch with its latch, frames round the side
breaker panels, small lamp boxes under the windscreen's corners, hooks, screws and panel joints."""
import math

from mathutils import Vector

from blender.cockpit import fit, wall
from blender.cockpit.details import screw
from blender.cockpit.names import BLUE, LINING
from blender.cockpit.places import SIDES
from blender.cockpit.rings import inset
from blender.cockpit.soft import smooth_path
from blender.cockpit.shapes import Solid, frame, place

# corners of the hatch on the right wall: photo 031 through its camera for the front half, 034 for the shape
HATCH = ((0.858, -1.880, -0.056), (0.900, -2.060, -0.066), (0.935, -2.170, -0.095), (0.985, -2.060, -0.285),
         (0.957, -1.790, -0.272))
LATCH = (-1.936, -0.075)
LATCH_COLOUR = "PLASTIC_TEAL"   # the photo of a 1999 aircraft: owner/dcmhb_cockpit.png
BREAKERS = ((-2.560, -0.5099, 1.0227), (-2.940, -0.5099, 1.0227), (-2.940, -0.0901, 1.0373),
            (-2.560, -0.0901, 1.0373))    # y, z, x of the plate's corners: the panels part's layout


# the underside of the glareshield's padded edge near its end, measured on the panels part's mesh
SHADE_END = ((0.600, -1.915, 0.112), (0.622, -1.945, 0.113), (0.640, -1.980, 0.122), (0.655, -2.020, 0.130),
             (0.666, -2.052, 0.1355))


def document_hatch(solid, side):
    """A thin moulded door with a dark gap round it, a latch at the top and a lip along its foot."""
    fit.laid(solid, [(side * x, y, z) for x, y, z in HATCH], LINING, 0.010, [0.014, 0.40, 0.040, 0.090, 0.018], 0.040,
             "PANEL_DARK")
    at = fit.on_wall(*LATCH, side, 0.010)
    solid.box((0.052, 0.036, 0.004), "BLACK", at @ place((0, 0, 0.0005)), 0.001, 1)
    solid.box((0.044, 0.022, 0.012), LATCH_COLOUR, at @ place((0, 0.004, 0.007), x=-10), 0.003)
    solid.box((0.040, 0.004, 0.010), "PLASTIC_GREY", at @ place((0, -0.010, 0.004)), 0.001, 1)
    rows = []
    for y in (-1.800, -1.850, -1.900, -1.950, -2.000):
        here = fit.on_wall(y, -0.300, side)
        rows.append([here @ Vector(p) for p in ((0, -0.010, -0.002), (0, 0.004, 0.018), (0, 0.007, 0.017),
                                                (0, -0.003, -0.002))])
    solid.loft(rows if side < 0 else rows[::-1], LINING)


def breaker_frame(solid, side):
    """A sloping frame from the wall to the edge of a side breaker panel, with a small rounded border."""
    middle = Vector((0, -2.750, -0.300))
    rings = [[], [], [], []]
    for y, z, x in fit.fine(BREAKERS, 0.09):
        edge = Vector((side * x, y, z))
        out = Vector((0, y - middle.y, z - middle.z)).normalized()
        rings[0].append(edge + out * 0.001 + Vector((side * 0.010, 0, 0)))
        rings[1].append(edge + out * 0.001 - Vector((side * 0.004, 0, 0)))
        rings[2].append(edge + out * 0.012 - Vector((side * 0.002, 0, 0)))
        far = edge + out * 0.030
        rings[3].append(Vector((fit.wall_x(far.y, far.z, side) + side * 0.004, far.y, far.z)))
    solid.loft(rings if side < 0 else rings[::-1], LINING, caps=(False, False))


def lamp_box(solid, side):
    """The small dark box let into the belt beside the glareshield's end (photo 031); its use is not known."""
    here, out = wall.near((side * 0.690, -2.025, 0.084))
    at = frame(here, out)
    ring = fit.rounded([(-0.025, -0.022), (0.025, -0.022), (0.025, 0.022), (-0.025, 0.022)], 0.005, 5)
    solid.plate(ring, 0.012, "PLASTIC_BLACK", at @ place((0, 0, 0.007)), 0.0022, 3)
    solid.box((0.037, 0.030, 0.004), "BLACK", at @ place((0, 0, 0.0063)), 0.0014, 2)
    solid.tube([at @ Vector((x, -0.0095, 0.0085)) for x in (-0.0165, -0.0155, 0.0155, 0.0165)],
               [0.0030, 0.0046, 0.0046, 0.0030], "STEEL", sides=16)


def shade_seal(solid, side):
    """A black rubber strip that closes the joint between the end of the glareshield and the belt, so that the sunlit
    ledge of the windscreen does not shine through. Photo 031 shows no light there; the strip itself is an estimate.
    Towards the window it draws in under the glareshield, so that no cut end shows."""
    rings, stations = [], smooth_path(SHADE_END, 6)
    for i, (x, y, z) in enumerate(stations):
        late = max(0.0, i / (len(stations) - 1) - 0.35) / 0.65
        edge = Vector((side * x, y, z))
        goal, out = wall.near(edge + Vector((side * 0.030, 0, -0.012)))
        goal = edge.lerp(goal - out * 0.006, math.sqrt(max(0.0, 1 - late * late)) * 0.98 + 0.02)
        middle = edge.lerp(goal, 0.5) - Vector((0, 0, 0.004))
        line = [edge, middle, goal]
        rings.append([(p.x, p.y, p.z + 0.0015) for p in line] + [(p.x, p.y, p.z - 0.0015) for p in line[::-1]])
    solid.loft(rings if side < 0 else rings[::-1], "RUBBER")


def hook(solid, side):
    """The pale U-shaped holder under the side window (photo 034), used here for the headset."""
    at = fit.on_wall(-2.462, -0.020, side, 0.0)
    plate = fit.rounded([(-0.032, -0.019), (0.032, -0.019), (0.032, 0.019), (-0.032, 0.019)], 0.007, 5)
    solid.plate(plate, 0.005, "TRIM_LIGHT", at @ place((0, 0, 0.004)), 0.0015, 3)
    side_view = [(-0.017, 0.000), (0.015, 0.000), (0.012, 0.024), (0.013, 0.032), (0.018, 0.039), (0.015, 0.045),
                 (0.008, 0.044), (0.000, 0.034), (-0.009, 0.022)]      # an arm that ends in an upturned nose
    line = [tuple(p)[:2] for p in smooth_path([(*p, 0) for p in side_view + side_view[:1]], 4)][:-1]
    for x in (-0.022, 0.022):
        rows = [[(x + across, y, z) for y, z in inset(line, by)] for across, by in (
            (-0.0055, 0.0018), (-0.0050, 0.0006), (-0.0037, 0.0), (0.0037, 0.0), (0.0050, 0.0006), (0.0055, 0.0018))]
        solid.loft(rows, "TRIM_LIGHT", at)
    for y in (-0.011, 0.011):
        screw(solid, at @ place((0, y, 0.0040)), 0.0026)


def screws(solid, side):
    """The domed screws that hold the belt and the wall panels (photos 031 to 034)."""
    for spot in ((0.700, -1.960, 0.000), (0.780, -2.075, 0.105), (0.640, -1.760, -0.010), (0.570, -2.340, 0.410),
                 (0.705, -2.185, 0.185), (0.905, -2.330, 0.050), (0.500, -2.330, 0.600), (0.560, -2.560, 0.585),
                 (0.620, -2.800, 0.600), (0.340, -2.135, 0.540), (0.850, -2.945, 0.450), (1.060, -2.960, 0.070)):
        here, out = wall.near((side * spot[0], spot[1], spot[2]))
        screw(solid, frame(here, out), 0.0055)
    for y, z in ((-1.900, -0.345), (-2.240, -0.330), (-2.490, -0.200), (-2.490, -0.070), (-2.985, -0.120),
                 (-2.985, -0.440)):
        screw(solid, fit.on_wall(y, z, side), 0.0055)


def joints(solid, side):
    """Fine dark joints between the moulded panels: one up from the breaker panel past the side window, one across
    the roof behind the hand rails. Places are estimates."""
    line = [fit.on_wall(-2.960, z, side, -0.0008) for z in (-0.50, -0.35, -0.20, -0.05, 0.10, 0.25, 0.40, 0.55)]
    solid.tube([at.translation for at in line], [0.0016] * len(line), "BLACK", sides=6)
    line = [fit.on_wall(-2.445, z, side, -0.0008) for z in (-0.29, -0.20, -0.12, -0.05)]
    solid.tube([at.translation for at in line], [0.0016] * len(line), "BLACK", sides=6)


def build(into):
    """All of it, the screws apart so that they can be dropped far away."""
    for side in SIDES:
        tag, solid, small = "L" if side < 0 else "R", Solid(), Solid()
        for part in (document_hatch, breaker_frame, lamp_box, hook, joints):
            part(solid, side)
        seal = Solid()
        shade_seal(seal, side)
        seal.thing("COCKPIT_SHADE_SEAL_" + tag, into)
        solid.box((0.020, 0.020, 0.014), BLUE, fit.on_wall(-2.300, -0.215, side, 0.006), 0.003, 1)
        solid.thing("COCKPIT_WALL_ITEMS_" + tag, into)
        screws(small, side)
        small.thing("COCKPIT_WALL_SCREWS_" + tag, into, detail=1)
