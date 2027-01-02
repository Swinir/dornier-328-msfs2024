"""The lever drum of the turboprop: power levers, condition levers, gust lock, brake and flap lever.

Angles and x come from photo 031 (CC-ACG) and agree within a degree with photo 035; the grips' height over the drum
was found by crossing both photos: 70 mm for the power levers, 23 mm under the surface for the flap lever.
"""
import math

from mathutils import Vector

from blender import decals, kit
from blender.panels import arcs, fasteners, grips, paints
from blender.panels.board import LIT, make, write_down
from blender.panels.places import DRUM_FRONT, DRUM_HALF, DRUM_RADIUS, DRUM_REAR
from blender.panels.solids import Solid

X = (1, 0, 0)
POWER = {"MAX": -2.1, "NORM T/O": -1.1, "FI": 12.8, "GI": 19.4, "REV": 26.2}
CONDITION = {"MAX": -2.0, "HIGH TAXI": 5.0, "MIN": 16.2, "FEA": 22.1, "FUEL OFF": 28.1}
FLAPS = {"0": 18.4, "12": 24.3, "20": 29.5, "32": 35.5}
# the handle brakes as far as it is pulled: LIGHT and MEDIUM are our own stops on the way to MAX
BRAKE = {"OFF": -2.7, "LIGHT": -0.8, "MEDIUM": 1.1, "MAX": 3.0, "PARK": 6.1}
GUST = {"OFF": -2.8, "ON": 9.0}
FLAP_LEFT, FLAP_RIGHT, FLAP_FRONT, FLAP_DEEP = 0.079, 0.147, 11.9, -0.038
RAIL = 0.0075                                   # width of a cheek beside the flap lever


def lever(name, solid, x, places, rest, into, label, page):
    """A lever on the drum's axis with its clip: 0 percent at its rearmost place, or at OFF."""
    names = list(places)
    first, last = (names[-1], names[0]) if name.startswith(("POWER", "CONDITION")) else (names[0], names[-1])
    start, end = places[first], places[last]
    made = make("PANELS_LEVER_" + name, solid, into, matrix=arcs.matrix(x, places[rest]))
    kit.moves(made, "CTL_" + name, [[0, {"turn": (X, start - places[rest])}], [100, {"turn": (X, end - places[rest])}]])
    percent = {one: round(100 * (angle - start) / (end - start), 1) for one, angle in places.items()}
    write_down("CTL_" + name, made, "lever", label, percent, rest=percent[rest], note="AOM 2, PDF page " + page)
    return made


def go_around(power, side, way, into):
    """The button on a power lever, which goes in by 1.5 mm (estimate)."""
    made = make("PANELS_LEVER_GA_" + side, grips.power_button(way), into, parent=power)
    kit.moves(made, "CTL_GA_" + side, [[0, {}], [100, {"slide": (-0.0015 * way, 0, 0)}]])
    write_down("CTL_GA_" + side, made, "button", "GA", {"OUT": 0, "IN": 100}, note="AOM 2, PDF page 171")


def written(made, text, place, height, into):
    """Letters on the outer side of a lever's part, at a place in the lever's own axes."""
    turn = made.matrix_basis.to_3x3()
    decals.label("PANELS_FACE_" + text.replace(" ", "_"), text, height, made.matrix_basis @ Vector(place),
                 turn @ Vector((0, 0, 1)), turn @ Vector((0, 1, 0)), None, into, "DECAL_COCKPIT", LIT, "plain", made)


def slots(solid):
    """The slots: black strips with brush lips on both sides."""
    for x, end in ((-0.092, 28), (-0.039, 28), (-0.066, 11), (0.020, 28), (0.048, 28), (0.105, 11.6)):
        solid = solid + arcs.strip(x - 0.0065, x + 0.0065, DRUM_FRONT, end, paints.KNOB, 0.0002)
        for way in (-1, 1):
            solid = solid + arcs.ridge(x + way * 0.0045, DRUM_FRONT, end, 0.0021, paints.BRUSH)
    return solid


def flap_floor(left, right, start, end):
    """The floor of the flap lever's box round the slot of its stem: a slot with round ends, sunk into the metal."""
    first, last, half, middle = 15.5, 35.2, 0.0050, 0.113
    turn = math.degrees(half / (DRUM_RADIUS + FLAP_DEEP))         # the angle that a round end takes up
    arc = [math.pi / 2 * i / 6 for i in range(7)]
    rows = [(first + turn * (1 - math.cos(one)), half * math.sin(one)) for one in arc]
    rows += [(angle, half) for angle in arcs.stations(first + turn, last - turn)[1:-1]]
    rows += [(first + last - angle, wide) for angle, wide in rows[6::-1]]
    solid = arcs.strip(left, right, start, first, paints.BLUE, FLAP_DEEP)
    solid = solid + arcs.strip(left, right, last, end, paints.BLUE, FLAP_DEEP)
    for (angle, wide), (then, wider) in zip(rows, rows[1:]):
        for way, side in ((-1, left), (1, right)):
            ring = [arcs.spot(x, at, DRUM_RADIUS + high) for x, at, high in (
                (side, angle, FLAP_DEEP), (side, then, FLAP_DEEP), (middle + way * wider, then, FLAP_DEEP),
                (middle + way * wide, angle, FLAP_DEEP), (middle + way * wide, angle, FLAP_DEEP - 0.0030),
                (middle + way * wider, then, FLAP_DEEP - 0.0030))]
            faces = [(0, 1, 2, 3), (3, 2, 5, 4)]
            solid = solid + Solid(ring, faces if way < 0 else [face[::-1] for face in faces], [paints.BLUE] * 2)
    return solid + arcs.strip(middle - half, middle + half, first, last, paints.KNOB, FLAP_DEEP - 0.0028)


def cheek(degrees):
    """How high the cheeks beside the flap lever stand over the drum: an arch that falls to the drum's rear end."""
    share = (degrees - FLAP_FRONT) / (DRUM_REAR - FLAP_FRONT)
    return 0.0030 + 0.0100 * math.sqrt(max(0.0, 1 - (2 * share - 0.75) ** 2 / 1.5625))


def shell():
    """The drum's skin with its slots, and the open box of the flap lever between two arched cheeks."""
    solid = arcs.strip(-DRUM_HALF, FLAP_LEFT, DRUM_FRONT, DRUM_REAR, paints.BLUE)
    solid = solid + arcs.strip(FLAP_LEFT, FLAP_RIGHT, DRUM_FRONT, FLAP_FRONT, paints.BLUE)
    solid = slots(solid)
    left, right, bar, shelf = FLAP_LEFT + RAIL, FLAP_RIGHT - RAIL, FLAP_FRONT + 1.0, FLAP_FRONT + 2.9
    for one, other in ((FLAP_LEFT, left), (right, FLAP_RIGHT)):
        solid = solid + arcs.strip(one, other, FLAP_FRONT, DRUM_REAR, paints.BLUE, cheek)
        solid = solid + arcs.slab(one, other, DRUM_REAR, 0.0, cheek(DRUM_REAR), paints.BLUE, -1)
    for x, way, low in ((left, 1, FLAP_DEEP), (right, -1, FLAP_DEEP), (FLAP_LEFT, -1, -0.002), (FLAP_RIGHT, 1, -0.002)):
        solid = solid + arcs.wall(x, FLAP_FRONT, DRUM_REAR, low, cheek, paints.BLUE, way)
    solid = solid + arcs.slab(FLAP_LEFT, FLAP_RIGHT, FLAP_FRONT, -0.002, cheek(FLAP_FRONT), paints.BLUE, 1)
    solid = solid + arcs.strip(left, right, FLAP_FRONT, bar, paints.BLUE, cheek(FLAP_FRONT))
    solid = solid + arcs.slab(left, right, bar, 0.0010, cheek(FLAP_FRONT), paints.BLUE, -1)
    solid = solid + arcs.strip(left, right, bar, shelf, paints.BLUE, 0.0010)     # the shelf with two screws
    solid = solid + arcs.slab(left, right, shelf, FLAP_DEEP, 0.0010, paints.BLUE, -1)
    solid = solid + flap_floor(left, right, shelf, 39.2)
    solid = solid + arcs.slab(left, right, 39.2, FLAP_DEEP, 0.0040, paints.BLUE, 1)
    return solid + arcs.strip(left, right, 39.2, DRUM_REAR, paints.BLUE, 0.0040)


def build(into):
    """The drum with every lever on it."""
    make("PANELS_DRUM", shell(), into, matrix=arcs.matrix())
    for number, x in enumerate((0.100, 0.126), 1):          # the chrome screws in front of the flap lever
        make("PANELS_DRUM_SCREW_%d" % number, fasteners.screw(0.0032).moved(z=DRUM_RADIUS + 0.0010), into,
             matrix=arcs.matrix(x, FLAP_FRONT + 1.95))["detail"] = 1
    for side, x, way in (("L", -0.092, -1), ("R", -0.039, 1)):
        made = lever("POWER_" + side, grips.power_lever(way), x, POWER, "FI", into, "POWER", "983, 984, 990")
        go_around(made, side, way, into)
    for side, x, way in (("L", 0.020, -1), ("R", 0.048, 1)):
        lever("CONDITION_" + side, grips.condition_lever(way), x, CONDITION, "FUEL OFF", into, "CONDITION", "983, 992")
    gust = lever("GUST_LOCK", grips.gust_lock(), -0.066, GUST, "ON", into, "GUST LOCK", "326")
    written(gust, "GUST LOCK", (0, 0.0110, 0.3321), 0.0042, into)
    lever("BRAKE", grips.brake_handle(), 0.105, BRAKE, "PARK", into, "emergency and parking brake", "705")
    lever("FLAPS", grips.flap_lever(), 0.113, FLAPS, "0", into, "FLAPS", "326")
