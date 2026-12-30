"""The metal of the pilots' belts: the round buckle, the tongues that go into it, the slides that set a strap's length
and the lugs that hold it. Five-point harness with a turning buckle; every size is an estimate from photos of others."""
import math

from mathutils import Vector

from blender.cockpit.shapes import place

FLAT = 0.0026     # thickness of a tongue


def tongue(solid, at):
    """A metal end that goes into the buckle: the strap comes round a bar and is sewn back on itself; in front of the
    bar the plate narrows to the flat tongue."""
    neck = [(-0.0265, -0.004), (-0.0245, -0.0085), (0.0245, -0.0085), (0.0265, -0.004), (0.0265, 0.0085),
            (0.0235, 0.0130), (0.0140, 0.0185), (0.0112, 0.0240), (0.0112, 0.0440), (0.0095, 0.0480), (0.0060, 0.0495),
            (-0.0060, 0.0495), (-0.0095, 0.0480), (-0.0112, 0.0440), (-0.0112, 0.0240), (-0.0140, 0.0185),
            (-0.0235, 0.0130), (-0.0265, 0.0085)]
    solid.plate(neck, FLAT, "CHROME", at @ place((0, 0, 0.0045)), 0.0007, 2, back=True)
    solid.box((0.0450, 0.0052, 0.0034), "BLACK", at @ place((0, 0.0030, 0.0032)), 0.0008, 1)      # its slot
    round_ = [(0.0046 * math.cos(turn), 0.0046 * math.sin(turn)) for turn in (math.tau * i / 12 for i in range(12))]
    solid.loft([[(x, -0.0010 + y, 0.0036 + z) for y, z in round_] for x in (-0.0215, 0.0215)], "BELT", at, uv=True)
    solid.lathe([(0.0042, 0.0), (0.0042, 0.0003), (0.0032, -0.0004), (0, -0.0004)], "STEEL",
                at @ place((0, 0.0385, 0.0046)), 14)                                             # where the catch bites


def buckle(solid, at):
    """The round buckle all belts meet in: a cast body with five mouths, and the cap that is turned to let go, with
    two finger ribs across it."""
    body = [(0, -0.0050), (0.0275, -0.0050), (0.0305, -0.0036), (0.0318, -0.0012), (0.0318, 0.0062), (0.0308, 0.0084),
            (0.0288, 0.0094), (0.0266, 0.0095), (0.0262, 0.0084), (0.0250, 0.0084)]
    solid.lathe(body, "STEEL", at, 40)
    cap = [(0.0250, 0.0084), (0.0250, 0.0126), (0.0243, 0.0143), (0.0226, 0.0152), (0.0200, 0.0154), (0.0192, 0.0147),
           (0.0100, 0.0143), (0, 0.0143)]
    solid.lathe(cap, "STEEL", at, 40)
    for turn in (0, 180):       # the finger ribs, highest at the rim
        arm = at @ place(z=turn)
        rings = [[(x * wide, y, 0.0135 + z * high) for x, z in ((1, 0), (0.86, 0.72), (0.45, 1), (-0.45, 1),
                                                                (-0.86, 0.72), (-1, 0))]
                 for y, wide, high in ((0.0012, 0.0030, 0.0040), (0.0100, 0.0038, 0.0060), (0.0195, 0.0048, 0.0078),
                                       (0.0232, 0.0044, 0.0070), (0.0246, 0.0032, 0.0040))]
        solid.loft(rings, "RED", arm)
    solid.lathe([(0.0062, 0.0140), (0.0062, 0.0182), (0.0050, 0.0192), (0.0016, 0.0190), (0, 0.0186)], "STEEL", at, 20)
    for turn in range(0, 360, 72):
        mouth = at @ place(z=turn) @ place((0, 0.0318, 0.0024))
        solid.box((0.0300, 0.0100, 0.0092), "STEEL", mouth, 0.0022, 2)
        solid.box((0.0244, 0.0030, 0.0046), "BLACK", mouth @ place((0, 0.0040, 0.0002)), 0.0006, 1)
        screw = at @ place(z=turn + 36) @ place((0, 0.0285, 0.0093))
        solid.lathe([(0.0021, 0), (0.0021, 0.0004), (0.0016, 0.0009), (0, 0.0009)], "CHROME", screw, 10)
        solid.mark(0.0029, 0.0006, "BLACK", screw @ place((0, 0, 0.0012), z=35 + turn))


def slide(solid, at, wide=0.044):
    """A three-bar slide: the strap comes up over the middle bar and goes down again, its free end lies on top."""
    half, high = wide / 2 + 0.0055, 0.0170
    corners = [(half, -high + 0.004), (half, high - 0.004), (half - 0.004, high), (-half + 0.004, high),
               (-half, high - 0.004), (-half, -high + 0.004), (-half + 0.004, -high), (half - 0.004, -high)]
    solid.tube([Vector((x, y, 0.0022)) for x, y in corners], [0.0026] * 8, "PLASTIC_BLACK", at, 8, closed=True)
    solid.tube([Vector((x, 0, 0.0026)) for x in (-half, half)], [0.0030, 0.0030], "PLASTIC_BLACK", at, 8)
    line = [(-0.0150, 0.0010), (-0.0085, 0.0018), (-0.0045, 0.0052), (0.0, 0.0070), (0.0045, 0.0052), (0.0085, 0.0018),
            (0.0150, 0.0010)]
    loop = [[(x * wide, y, z + t) for x, t in ((-0.5, 0), (0.5, 0), (0.5, 0.0020), (-0.5, 0.0020))] for y, z in line]
    solid.loft(loop, "BELT", at, uv=True)


def lug(solid, side, y, z):
    """Where a lap strap is bolted to the seat: a pressed eye, the bolt with its washer, the strap's bar."""
    at = place((side * 0.262, y, z), x=-18) @ place(y=90 * side)
    eye = [(-0.0350, -0.0110), (-0.0250, -0.0150), (0.0180, -0.0170), (0.0220, -0.0130), (0.0220, 0.0130),
           (0.0180, 0.0170), (-0.0250, 0.0150), (-0.0350, 0.0110), (-0.0390, 0.0)]
    solid.plate(eye if side > 0 else [(x, -v) for x, v in eye[::-1]], 0.0032, "STEEL", at, 0.0008, 1, back=True)
    bolt = at @ place((0.0, 0, 0) if side > 0 else (0.0, 0, 0))
    solid.lathe([(0.0105, 0), (0.0105, 0.0012), (0.0088, 0.0014)], "CHROME", bolt, 18)
    solid.lathe([(0.0075, 0.0012), (0.0075, 0.0052), (0.0066, 0.0060), (0.0030, 0.0060), (0.0026, 0.0052), (0, 0.0052)],
                "STEEL", bolt, 6)
