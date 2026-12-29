"""Rudder pedals: a hollow black plate with bright edges on a ribbed foot bar, on a post that comes up
through the floor (operating manual 14-01-00).

Photos 031 and 035: 0.12 m wide and 0.25 m high, 0.62 m below the wheels, a pair about 0.4 m apart. The first officer's
are the captain's mirrored. Travel is an estimate; the photos show them at rest.
"""
from blender import kit
from blender.cockpit.places import FLOOR, SIDES
from blender.cockpit.shapes import Solid, place

FOOT_Y, FOOT_Z = -1.445, -0.815      # the foot bar at the plate's lower edge
OUTER_X, INNER_X = 0.712, 0.322
HINGE_Z = -1.150                     # the hinge of the posts under the floor: estimate
SWING = 12.0                         # degrees each way
HALF = 0.062


def plate(solid):
    """The plate, bent like a shallow spoon, with a rim. Local axes: foot bar at the origin, y forward, z up."""
    curve = [(0.000, 0.000), (0.012, 0.012), (0.026, 0.034), (0.034, 0.070), (0.036, 0.120), (0.034, 0.180),
             (0.030, 0.228), (0.024, 0.246)]
    for x0, x1, front, name in ((-HALF, HALF, 0.0, "RUBBER"), (-HALF - 0.004, -HALF, -0.006, "CHROME"),
                                (HALF, HALF + 0.004, -0.006, "CHROME")):
        rings = [[(x0, y + front, z), (x1, y + front, z), (x1, y + 0.008, z), (x0, y + 0.008, z)] for y, z in curve]
        solid.loft(rings, name)
    solid.box((2 * HALF + 0.008, 0.012, 0.004), "CHROME", place((0, 0.026, 0.248), x=-8), 0.001, 1)


def foot_bar(solid):
    """The ribbed bar the shoe rests on, with its brass-coloured ends."""
    solid.box((2 * HALF + 0.008, 0.030, 0.026), "PLASTIC_BLACK", place((0, -0.004, -0.008)), 0.004, 2)
    for i in range(5):
        solid.box((2 * HALF + 0.010, 0.0022, 0.0028), "STEEL", place((0, -0.0195, -0.017 + 0.0045 * i)), 0.0006, 1)
    solid.tube([(-HALF - 0.014, 0.004, -0.006), (HALF + 0.014, 0.004, -0.006)], [0.0075, 0.0075], "CADMIUM", sides=10)


def post(solid, low, inner):
    """The post under the foot bar, the brake link behind the plate on its `inner` side (-1 or 1), where the wall
    leaves room, and the rod that runs forward."""
    solid.tube([(0, 0.012, -0.004), (0, 0.026, -0.050), (0, 0.030, low)], [(0.013, 0.020)] * 3, "PANEL_DARK", sides=8)
    solid.lathe([(0, -0.024), (0.016, -0.024), (0.016, 0.024), (0, 0.024)], "BARE_METAL",
                place((0, 0.016, -0.012), y=90), 14)
    link = [(inner * 0.030, y, z) for y, z in ((0.040, 0.090), (0.062, 0.020), (0.040, low))]
    solid.tube(link, [0.006] * 3, "STEEL", sides=8)
    rod = [(inner * 0.014, 0.030, -0.100), (inner * 0.014, 0.150, -0.106)]
    solid.tube(rod, [0.0075, 0.0075], "BARE_METAL", sides=8)


def build(into):
    """Four pedals that swing about their hinges under the floor, and the dark slots that their posts go through."""
    low = HINGE_Z - FOOT_Z
    slots = Solid()
    for side in SIDES:
        for x in (OUTER_X, INNER_X):
            solid, foot = Solid(), place((0, -0.030, -low))
            for part in (plate, foot_bar):
                part(solid)
            post(solid, low + 0.136, -side)      # they end in the slot
            solid.points = [foot @ point for point in solid.points]
            left = side * x < side * (OUTER_X + INNER_X) / 2
            name = "COCKPIT_PEDAL_%s_%s" % ("L" if side < 0 else "R", "LEFT" if left else "RIGHT")
            made = solid.thing(name, into, None, (side * x, FOOT_Y + 0.030, HINGE_Z))
            way = -1 if left else 1    # 0 = full left rudder: the left pedal is forward
            kit.moves(made, "CTL_PEDALS", [(0, {"turn": ((1, 0, 0), way * SWING)}), (50, {}),
                                           (100, {"turn": ((1, 0, 0), -way * SWING)})])
            slots.box((0.074, 0.150, 0.008), "BLACK", place((side * x, FOOT_Y + 0.030, FLOOR + 0.004)), 0.002, 1)
    slots.thing("COCKPIT_PEDAL_SLOTS", into)
