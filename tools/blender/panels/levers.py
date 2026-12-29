"""The lever drum of the turboprop: power levers, condition levers, gust lock, brake and flap lever.

Angles and x come from photo 031 (CC-ACG) and agree within a degree with photo 035; the grips' height over the drum
was found by crossing both photos: 70 mm for the power levers, 23 mm under the surface for the flap lever.
"""
from mathutils import Vector

from blender import decals, kit
from blender.panels import arcs, paints
from blender.panels.board import LIT, make, write_down
from blender.panels.places import DRUM_FRONT, DRUM_HALF, DRUM_REAR
from blender.panels.solids import block, lathe, level, loft, rect, total

X = (1, 0, 0)
GRIP = 0.370                                    # the power and condition grips' distance from the drum's axis
POWER = {"MAX": -2.1, "NORM T/O": -1.1, "FI": 12.8, "GI": 19.4, "REV": 26.2}
CONDITION = {"MAX": -2.0, "HIGH TAXI": 5.0, "MIN": 16.2, "FEA": 22.1, "FUEL OFF": 28.1}
FLAPS = {"0": 18.4, "12": 24.3, "20": 29.5, "32": 35.5}
BRAKE = {"OFF": -2.7, "MAX": 3.0, "PARK": 6.1}
GUST = {"OFF": -2.8, "ON": 9.0}
FLAP_LEFT, FLAP_RIGHT, FLAP_FRONT, FLAP_DEEP = 0.079, 0.147, 11.9, -0.038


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


def arm(top, wide=0.0075, deep=0.0170, foot=0.265):
    """The flat black blade of a lever, with rounded edges."""
    return loft([level(rect(wide, deep, 0.0025), foot), level(rect(wide, deep, 0.0025), top)], paints.KNOB)


def power_lever(way):
    """One power lever: a thick grip that almost touches the other one, its button outside, the latch below."""
    inner, outer = -0.0255 * way, 0.0195 * way      # the grips almost touch over the gust lock
    profile = [(0.0, 0.0170), (0.0006, 0.0198), (0.0022, 0.0208), (0.0330, 0.0208), (0.0334, 0.0201), (0.0340, 0.0208),
               (0.0425, 0.0208), (0.0444, 0.0198), (0.0450, 0.0170)]
    grip = lathe([(radius, along) for along, radius in profile], paints.LEVER, 28, True, True)
    grip = grip.turned("Y", 90 * way).moved(inner, 0, GRIP)
    button = lathe([(0.0065, 0.0), (0.0065, 0.0035), (0.0050, 0.0045)], paints.KNOB, 16)
    button = button.turned("Y", 90 * way).moved(outer, 0, GRIP + 0.002)
    latch = lathe([(0.0070, -0.0105), (0.0080, -0.0095), (0.0080, 0.0095), (0.0070, 0.0105)], paints.KNOB, 16, True,
                  True)
    pin = lathe([(0.0022, -0.0120), (0.0022, 0.0120)], paints.METAL, 10, True, True)
    low = [part.turned("Y", 90).moved(0.002 * way, -0.007, 0.3230) for part in (latch, pin)]
    return total([arm(GRIP - 0.012), grip, button] + low)


def condition_lever(way):
    """One condition lever: three round ribs one above the other, and a small latch piece on its outer side."""
    ribs = []
    for i in range(3):
        rib = lathe([(0.0120, 0.0), (0.0140, 0.0015), (0.0140, 0.0190), (0.0120, 0.0205)], paints.LEVER, 20, True,
                    True)
        ribs.append(rib.turned("Y", 90).moved(-0.01025, 0, GRIP - 0.016 + 0.016 * i))
    core = block(0.0198, 0.0200, GRIP - 0.028, GRIP + 0.026, paints.LEVER, 0.0010, 0.0, True)
    latch = block(0.0085, 0.0120, 0.3300, 0.3450, paints.KNOB, 0.0015, 0.0030, True).moved(way * 0.0150, -0.002)
    stem = block(0.0040, 0.0070, 0.3000, 0.3300, paints.KNOB).moved(way * 0.0130, -0.002)
    return total([arm(GRIP - 0.020), core, latch, stem] + ribs)


def brake_handle():
    """The bent grey blade of the emergency and parking brake with yellow stripes low on its back (photo 031)."""
    spine = [(0.0040, 0.3130, 0.0165), (0.0045, 0.3280, 0.0180), (0.0050, 0.3500, 0.0185), (0.0065, 0.3650, 0.0185),
             (0.0110, 0.3830, 0.0190), (0.0165, 0.4010, 0.0195), (0.0182, 0.4120, 0.0205), (0.0150, 0.4210, 0.0270),
             (0.0120, 0.4260, 0.0250)]
    rings = [[(x + shift, y + 0.0100, far) for x, y in rect(wide, 0.0095, 0.0030)] for shift, far, wide in spine]
    solid = arm(0.3150, 0.0060, 0.0120) + loft(rings, paints.LEVER, floor=True)
    for i in range(5):
        low = 0.3260 + 0.0085 * i
        outline = [(0.0122, low), (0.0122, low + 0.0046), (-0.0034, low + 0.0066), (-0.0034, low + 0.0020)]
        patch = loft([[(x, 0.0053, z) for x, z in outline], [(x, 0.0050, z) for x, z in outline]], paints.YELLOW)
        solid = solid + patch
    return solid


def flap_paddle():
    """The white paddle of the flap lever; it runs in a hollow, so its middle lies under the drum's surface."""
    paddle = block(0.0520, 0.0300, 0.2700, 0.2880, paints.WHITE, 0.0030, 0.0040, True)
    screw = lathe([(0.0022, 0.0), (0.0022, 0.0006), (0.0012, 0.0008)], paints.METAL, 10).moved(0, -0.0090, 0.2880)
    return paddle + block(0.0080, 0.0120, 0.2500, 0.2710, paints.KNOB) + screw


def gust_lock():
    """The short black lever between the power levers, with a bar across both of them in front of its head. OFF, the
    bar lies in front of the levers' take-off place (AOM 2, PDF page 326)."""
    head = block(0.0170, 0.0120, 0.3140, 0.3330, paints.KNOB, 0.0020, 0.0030, True)
    across = block(0.0640, 0.0100, 0.3180, 0.3320, paints.KNOB, 0.0015, 0.0020, True).moved(0, 0.0110)
    lip = block(0.0636, 0.0022, 0.3200, 0.3300, paints.METAL, 0.0005, 0.0, True).moved(0, 0.0049)
    return total([arm(0.3150, 0.0065, 0.0100), head, across, lip])


def written(made, text, place, height, into):
    """Letters on the outer side of a lever's part, at a place in the lever's own axes."""
    turn = made.matrix_basis.to_3x3()
    decals.label("PANELS_LEGEND_" + text.replace(" ", "_"), text, height, made.matrix_basis @ Vector(place),
                 turn @ Vector((0, 0, 1)), turn @ Vector((0, 1, 0)), None, into, "DECAL_COCKPIT", LIT, "plain", made)


def slots(solid):
    """The slots: black strips with brush lips on both sides."""
    for x, end in ((-0.092, 28), (-0.039, 28), (-0.066, 11), (0.020, 28), (0.048, 28), (0.105, 11.6)):
        solid = solid + arcs.strip(x - 0.0065, x + 0.0065, DRUM_FRONT, end, paints.KNOB, 0.0002)
        for way in (-1, 1):
            solid = solid + arcs.ridge(x + way * 0.0045, DRUM_FRONT, end, 0.0021, paints.BRUSH)
    return solid


def shell():
    """The drum's skin with its slots, and the hollow of the flap lever."""
    solid = arcs.strip(-DRUM_HALF, FLAP_LEFT, DRUM_FRONT, DRUM_REAR, paints.BLUE)
    solid = solid + arcs.strip(FLAP_LEFT, FLAP_RIGHT, DRUM_FRONT, FLAP_FRONT, paints.BLUE)
    solid = slots(solid)
    left, right, front = FLAP_LEFT + 0.0075, FLAP_RIGHT - 0.0075, FLAP_FRONT + 1.2
    low, high = 0.300 + FLAP_DEEP, 0.3040
    for one, other in ((FLAP_LEFT, left), (right, FLAP_RIGHT)):         # the raised rails with the numbers
        solid = solid + arcs.strip(one, other, FLAP_FRONT, DRUM_REAR, paints.BLUE, 0.0040)
    for x, way, deep in ((left, 1, low), (right, -1, low), (FLAP_LEFT, -1, 0.298), (FLAP_RIGHT, 1, 0.298)):
        solid = solid + arcs.wall(x, FLAP_FRONT, DRUM_REAR, deep, high, paints.BLUE, way)
    solid = solid + arcs.strip(left, right, front, 39.2, paints.BLUE, FLAP_DEEP)
    solid = solid + arcs.strip(left, right, 39.2, DRUM_REAR, paints.BLUE, 0.0040)
    solid = solid + arcs.slab(left, right, 39.2, low, high, paints.BLUE, 1)
    solid = solid + arcs.strip(0.109, 0.117, 15, 38, paints.KNOB, FLAP_DEEP + 0.0002)
    solid = solid + arcs.strip(left, right, FLAP_FRONT, front, paints.BLUE, 0.0040)
    solid = solid + arcs.slab(left, right, front, low, high, paints.BLUE, -1)
    solid = solid + arcs.slab(FLAP_LEFT, FLAP_RIGHT, FLAP_FRONT, 0.298, high, paints.BLUE, 1)
    return solid


def build(into):
    """The drum with every lever on it."""
    make("PANELS_DRUM", shell(), into, matrix=arcs.matrix())
    for side, x, way in (("L", -0.092, -1), ("R", -0.039, 1)):
        lever("POWER_" + side, power_lever(way), x, POWER, "FI", into, "POWER", "983, 984, 990")
    for side, x, way in (("L", 0.020, -1), ("R", 0.048, 1)):
        lever("CONDITION_" + side, condition_lever(way), x, CONDITION, "FUEL OFF", into, "CONDITION", "983, 992")
    gust = lever("GUST_LOCK", gust_lock(), -0.066, GUST, "ON", into, "GUST LOCK", "326")
    written(gust, "GUST LOCK", (0, 0.0110, 0.3321), 0.0042, into)
    lever("BRAKE", brake_handle(), 0.105, BRAKE, "PARK", into, "emergency and parking brake", "705")
    lever("FLAPS", flap_paddle(), 0.113, FLAPS, "0", into, "FLAPS", "326")
