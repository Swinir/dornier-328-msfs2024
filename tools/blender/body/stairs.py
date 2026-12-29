"""The stairs on the inner side of the entrance door, with their rails.

AAIB bulletin 3/2004 on G-BWIR shows them open (figures 1, 4, 6) and folded (figure 5): five treads with dark covers
between two side plates. The operating manual of the 328-100 (02-02-00, page 4) draws the rails, the closed risers and a
light in four of them. Sizes are estimates from the door's 1.70 m height in those pictures."""
import math

from mathutils import Vector

from blender import kit
from blender.body.shapes import Pieces

OPEN = 128.0                 # degrees from closed to open; the door's lowest place then clears the ground by 0.23 m
MIDDLE = 4.0075              # metres behind the nose: the middle of the doorway
HALF = 0.270                 # half the width between the side plates
TREADS = (0.215, 0.47, 0.77, 1.07, 1.34)  # along the stairs from the hinge
NEAR, FAR = 0.075, 0.235     # the side plates reach this far in from the hinge line


def rest(outward, up):
    """A place of the open stairs (metres out from the hinge and up) where it is when they are folded."""
    angle = math.radians(OPEN)
    x, z = -outward, up
    return x * math.cos(angle) + z * math.sin(angle), z * math.cos(angle) - x * math.sin(angle)


def _tread(pieces, along):
    """A tread that lies level when the stairs are open: a board with a dark cover and a bright nose."""
    angle = math.radians(OPEN)
    out, up = along * math.sin(angle), along * math.cos(angle)
    lift = 0.110
    for low, high, start, end, material in ((lift - 0.022, lift, -0.115, 0.135, "PAINT_WHITE"),
                                            (lift, lift + 0.004, -0.105, 0.105, "PLASTIC_BLACK"),
                                            (lift, lift + 0.005, 0.107, 0.133, "BARE_METAL")):
        ends = [(out + start, up + low), (out + end, up + low), (out + end, up + high), (out + start, up + high)]
        shape = [rest(*end) for end in ends]
        width = HALF - 0.004
        pieces.plate([(x, -width, z) for x, z in shape], (0, 2 * width, 0), material)


def _riser(pieces, one, other):
    """The board between two treads, upright when the stairs are open, with the slot of a step light in it."""
    angle, lift = math.radians(OPEN), 0.110
    out, width = one * math.sin(angle) + 0.126, HALF - 0.004
    high, low = one * math.cos(angle) + lift - 0.022, other * math.cos(angle) + lift
    lamp = (low + high) / 2 + 0.03  # its place: photos of open doors, front half of the board, near the upper edge
    for start, end, bottom, top, middle, half, material in (
            (0.0, 0.005, low, high, 0.0, width, "PAINT_WHITE"),
            (0.005, 0.010, lamp - 0.018, lamp + 0.018, 0.13, 0.036, "BARE_METAL"),
            (0.010, 0.016, lamp - 0.010, lamp + 0.010, 0.13, 0.026, "LIGHT_WHITE")):
        ends = [(out + start, bottom), (out + end, bottom), (out + end, top), (out + start, top)]
        pieces.plate([(x, middle - half, z) for x, z in (rest(*end) for end in ends)], (0, 2 * half, 0), material)


def build(into, hinge, sill):
    """Side plates, treads and rails, hanging on the door's hinge at `sill`."""
    offset = -MIDDLE - sill.y
    pieces = Pieces()
    for way in (-1, 1):
        y = way * HALF + offset
        plate = [(NEAR, y, 0.045), (0.02, y, 0.060), (NEAR - 0.05, y, 0.45), (NEAR - 0.055, y, 1.30),
                 (NEAR + 0.02, y, 1.42), (FAR - 0.03, y, 1.42), (FAR, y, 1.36), (FAR, y, 0.11), (FAR - 0.05, y, 0.045)]
        pieces.plate(plate, (0, way * 0.022, 0), "PAINT_WHITE")
        pieces.plate([(NEAR + 0.01, y + way * 0.022, 0.10), (NEAR + 0.01, y + way * 0.022, 1.30),
                      (NEAR + 0.03, y + way * 0.022, 1.30), (NEAR + 0.03, y + way * 0.022, 0.10)],
                     (0, way * 0.010, 0), "PAINT_WHITE")
        # The arm that carries door and stairs, with its fitting at the hinge near the cabin floor: open-door photos.
        out = y + way * 0.022
        pieces.plate([(0.115, out, 0.065), (0.222, out, 0.070), (0.230, out, 0.250), (0.120, out, 0.300)],
                     (0, way * 0.004, 0), "PAINT_WHITE")
        pieces.plate([(0.160, out, 0.075), (0.215, out, 0.075), (0.153, out, 0.600), (0.119, out, 0.600)],
                     (0, way * 0.007, 0), "PAINT_WHITE")
        pieces.turned([(0.0, 0.0), (0.030, 0.0), (0.030, 0.008), (0.012, 0.010), (0.0, 0.010)], (0.136, out, 0.600),
                      (0, way, 0), "STEEL", sides=16)
        for z in (0.10, 0.30, 0.55, 0.80, 1.05, 1.30):  # bolts of the treads, estimate
            pieces.turned([(0.0, 0.0), (0.009, 0.0), (0.009, 0.004), (0.006, 0.006), (0.0, 0.006)],
                          (FAR - 0.035, y + way * 0.022, z), (0, way, 0), "STEEL", sides=6)
    steps = Pieces()
    for along in TREADS:
        _tread(steps, along)
    for one, other in zip(TREADS, TREADS[1:]):
        _riser(steps, one, other)
    for x, z in ((NEAR + 0.02, 0.26), (NEAR + 0.02, 0.90)):
        steps.tube([(x, -HALF, z), (x, HALF, z)], 0.012, "PAINT_WHITE")
    made = [pieces.made("BODY_STAIRS_SIDES", into, hinge, bevel=0.0015)]
    treads = steps.made("BODY_STAIRS_TREADS", into, hinge, bevel=0.0015)
    treads.location = (0, offset, 0)
    made.append(treads)
    return made + rails(into, hinge, offset)


def rails(into, hinge, offset):
    """The handrails unfold as the door opens (operating manual, 02-02-00, page 4): a long one on the rear side, whose
    upper half folds back on the lower, and a short loop on the front side. Each stands on two posts that turn from
    hanging down beside the folded stairs to upright on the open ones."""
    made, high, inward = [], 0.55, FAR - 0.05
    swing = 180.0 - OPEN
    turns = [(0, 0.0), (15, 0.0), (40, 0.3), (60, 0.55), (80, 0.8), (100, 1.0)]

    def top(share):
        angle = math.radians(swing * share)
        return Vector((math.sin(angle), 0.0, -math.cos(angle))) * high
    for way, letter, feet in ((-1, "REAR", (0.68, 1.15)), (1, "FRONT", (0.68, 0.98))):
        y, long = way * (HALF + 0.042) + offset, feet[1] - feet[0]
        for number, z in enumerate(feet, 1):
            post = Pieces()
            post.tube([(0, 0, 0), top(0)], 0.012, "PAINT_WHITE")
            post.turned([(0.0, -0.014), (0.020, -0.014), (0.020, 0.014), (0.0, 0.014)], (0, 0, 0), (0, 1, 0),
                        "STEEL", 12)
            thing = post.made("BODY_STAIRS_POST_%s_%d" % (letter, number), into, hinge, (inward, y, z),
                              origin=(0, 0, 0))
            kit.moves(thing, "DOOR_ENTRANCE", [(at, {"turn": ((0, 1, 0), -swing * share)}) for at, share in turns])
            made.append(thing)
        rail = Pieces()
        ends = [(0, 0, -0.06), (0, 0, long + 0.10), (0.03, 0, long + 0.22)]
        if way > 0:  # the loop runs round to its posts
            ends = [(-0.06, 0, -0.03), (-0.02, 0, -0.01), (0, 0, 0.03), (0, 0, long - 0.03), (-0.02, 0, long + 0.01),
                    (-0.06, 0, long + 0.03)]
        rail.tube(ends, 0.015, "PAINT_WHITE", sides=10)
        thing = rail.made("BODY_STAIRS_RAIL_" + letter, into, hinge,
                          Vector((inward, y + way * 0.024, feet[0])) + top(0), origin=(0, 0, 0))
        kit.moves(thing, "DOOR_ENTRANCE", [(at, {"slide": tuple(top(share) - top(0))}) for at, share in turns])
        made.append(thing)
        if way < 0:
            half = Pieces()
            half.tube([(0, 0, 0), (0, 0, 0.44), (0.05, 0, 0.52)], 0.015, "PAINT_WHITE", sides=10)
            half.turned([(0.0, -0.020), (0.020, -0.020), (0.020, 0.045), (0.0, 0.045)], (0, 0, 0), (0, 1, 0),
                        "STEEL", 12)
            upper = half.made("BODY_STAIRS_RAIL_REAR_UPPER", into, thing, (0, 0.032, -0.06), origin=(0, 0, 0))
            kit.moves(upper, "DOOR_ENTRANCE", [(0, {}), (40, {}), (70, {"turn": ((0, 1, 0), -90)}),
                                               (100, {"turn": ((0, 1, 0), -180)})])
            made.append(upper)
    return made
