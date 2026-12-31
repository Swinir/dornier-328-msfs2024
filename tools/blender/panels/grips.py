"""The levers of the pedestal, each in its own axes: the origin on the drum's axis, z along the lever, y forward.

Shapes from photos of three turboprops, among them 031 (CC-ACG); sizes measured against the lever drum of 300 mm.
"""
import math

import numpy as np

from blender.panels import paints
from blender.panels.solids import block, circle, lathe, loft, rect, shrunk, total

GRIP = 0.370                                    # the power and condition grips' distance from the drum's axis


def limb(stations, paint=paints.KNOB, round_=0.32):
    """A bar with rounded edges through sections (x, y, z, width, depth, degrees it leans forward). `round_` is the
    radius of its edges as a share of its thinner side."""
    rings = []
    for x, y, z, wide, deep, lean in stations:
        turn, outline = math.radians(lean), rect(wide, deep, min(wide, deep) * round_, 4)
        rings.append([(x + a, y + b * math.cos(turn), z - b * math.sin(turn)) for a, b in outline])
    return loft(rings, paint, floor=True)


def flowing(stations, parts=4):
    """The same bar with more sections on smooth lines between the given ones."""
    p = np.array(stations, float)
    p, made = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]), []
    for i in range(1, len(p) - 2):
        for t in np.arange(parts) / parts:
            made.append(0.5 * (2 * p[i] + (p[i + 1] - p[i - 1]) * t
                               + (2 * p[i - 1] - 5 * p[i] + 4 * p[i + 1] - p[i + 2]) * t * t
                               + (3 * p[i] - p[i - 1] - 3 * p[i + 1] + p[i + 2]) * t ** 3))
    return [tuple(map(float, one)) for one in made + [p[-2]]]


def arm(top, wide=0.0075, deep=0.0170, foot=0.265):
    """The flat black blade of a lever."""
    return limb([(0, 0, foot, wide, deep, 0), (0, 0, top, wide, deep, 0)])


def power_lever(way):
    """One power lever: a thick grip across that almost touches the other one, and an arm with a knee that sweeps back
    under it. The button at its outer end is power_button()."""
    inner = -0.0255 * way
    profile = [(0.0, 0.0170), (0.0006, 0.0198), (0.0022, 0.0208), (0.0330, 0.0208), (0.0334, 0.0201), (0.0340, 0.0208),
               (0.0425, 0.0208), (0.0436, 0.0205), (0.0444, 0.0198), (0.0449, 0.0186), (0.0450, 0.0170)]
    grip = lathe([(radius, along) for along, radius in profile], paints.LEVER, 48, True, True)
    grip = grip.turned("Y", 90 * way).moved(inner, 0, GRIP)
    low = limb([(0, 0, 0.2650, 0.0075, 0.0150, 0), (0, 0, 0.3020, 0.0075, 0.0150, 0),
                (0, -0.0060, 0.3230, 0.0085, 0.0130, 0)])
    high = limb([(0, -0.0070, 0.3180, 0.0090, 0.0130, 0), (0, -0.0055, 0.3300, 0.0085, 0.0120, 0),
                 (0, 0, 0.3540, 0.0165, 0.0190, 0)])
    knee = lathe([(0.0060, -0.0092), (0.0072, -0.0082), (0.0072, 0.0082), (0.0060, 0.0092)], paints.KNOB, 16, True,
                 True).turned("Y", 90).moved(0, -0.0070, 0.3230)
    pin = lathe([(0.0024, -0.0100), (0.0024, 0.0100)], paints.METAL, 10, True, True)
    return total([low, high, knee, pin.turned("Y", 90).moved(0, -0.0070, 0.3230), grip])


def power_button(way):
    """The go-around button on a power lever's outer end, in the lever's axes."""
    button = lathe([(0.0065, 0.0), (0.0065, 0.0035), (0.0050, 0.0045)], paints.KNOB, 16)
    return button.turned("Y", 90 * way).moved(0.0195 * way, 0, GRIP + 0.002)


def rib(wide, high, deep):
    """One rib of a condition grip: a flat roller across, with a fine groove round its middle."""
    half, sections = wide / 2, []
    for x, share in ((-half, 0.80), (-half + 0.0012, 1.0), (-0.0004, 1.0), (0.0, 0.94), (0.0004, 1.0),
                     (half - 0.0012, 1.0), (half, 0.80)):
        sections.append([(x, deep / 2 * share * a, high / 2 * share * b) for a, b in circle(1.0, 32)])
    return loft(sections, paints.LEVER, floor=True)


def condition_lever(way):
    """One condition lever: three round ribs one above the other, a little larger downwards, and the black key of the
    latch, which stands out on the outer side below."""
    ribs = [rib(0.0195, 0.0168, 0.0240).moved(z=GRIP + 0.0165), rib(0.0205, 0.0172, 0.0265).moved(z=GRIP + 0.0010),
            rib(0.0215, 0.0176, 0.0290).moved(z=GRIP - 0.0150)]
    core = block(0.0185, 0.0170, GRIP - 0.0180, GRIP + 0.0180, paints.LEVER, 0.0010, 0.0, True)
    key = limb([(0, 0, 0.0, 0.0085, 0.0110, 0), (0, 0, 0.0100, 0.0095, 0.0120, 0), (0, 0, 0.0125, 0.0115, 0.0140, 0)])
    key = key.turned("Y", 90 * way).moved(way * 0.0080, -0.002, GRIP - 0.0225)
    return total([arm(GRIP - 0.020), core, key] + ribs)


def brake_handle():
    """The handle of the emergency and parking brake: a pistol grip on a thin metal neck, its top bent forward like a
    beak, five yellow bars across its back."""
    neck = limb([(0, 0, 0.265, 0.0060, 0.0100, 0), (0.0010, 0.0020, 0.3080, 0.0060, 0.0090, 0),
                 (0.0040, 0.0060, 0.3220, 0.0080, 0.0090, 0)], paints.METAL)
    grip = [(0.0040, 0.0065, 0.3170, 0.0150, 0.0130, 0), (0.0044, 0.0070, 0.3230, 0.0190, 0.0160, 0),
            (0.0052, 0.0070, 0.3450, 0.0205, 0.0170, 0), (0.0068, 0.0068, 0.3660, 0.0210, 0.0175, 0),
            (0.0105, 0.0066, 0.3860, 0.0215, 0.0180, 0), (0.0145, 0.0080, 0.4030, 0.0220, 0.0180, 12),
            (0.0162, 0.0135, 0.4150, 0.0220, 0.0160, 38), (0.0155, 0.0225, 0.4215, 0.0190, 0.0115, 65),
            (0.0140, 0.0315, 0.4235, 0.0140, 0.0070, 80)]

    def back(z):
        """Where the grip's rear side is at a height: (middle, y)."""
        for one, other in zip(grip, grip[1:]):
            if one[2] <= z <= other[2]:
                share = (z - one[2]) / (other[2] - one[2])
                x, y, _, _, deep, _ = (a + (b - a) * share for a, b in zip(one, other))
                return x, y - deep / 2
        raise ValueError("the grip does not reach that far")
    bars = []
    for i in range(5):
        low = 0.3270 + 0.0083 * i
        x, y = back(low + 0.0030)
        left, right = x - 0.0072, x + 0.0072
        outline = [(right, low), (right, low + 0.0050), (left, low + 0.0068), (left, low + 0.0018)]
        bars.append(loft([[(a, y + 0.0004, z) for a, z in outline], [(a, y - 0.0003, z) for a, z in outline]],
                         paints.YELLOW))
    x, y, z, wide, deep, lean = grip[-1]          # its end is round, not cut off
    ends = [(x, y + step * 0.0024, z + step * 0.0004, wide * share, deep * share, lean)
            for step, share in ((0.5, 0.93), (0.8, 0.76), (1.0, 0.45))]
    return total([neck, limb(flowing(grip) + ends, paints.LEVER, 0.42)] + bars)


def flap_lever():
    """The flap lever, as wide as its gate: a block of white plastic that light shines into, so its white core lies
    under a clear skin, and a whiter plate on its front edge. The block's face slants to the rear (photos fr25449_p1420063
    and 035). The lever runs in a hollow, so most of it lies under the drum's surface."""
    side = [(0.0145, 0.2660), (0.0145, 0.2915), (0.0135, 0.2925), (0.0010, 0.2925), (-0.0005, 0.2920),
            (-0.0142, 0.2838), (-0.0155, 0.2818), (-0.0160, 0.2800), (-0.0160, 0.2660)]
    half = 0.0250
    ends = [(half * way + way * along, less) for way, pairs in (
        (-1, ((0, 0.0010), (-0.0003, 0.0003), (-0.0010, 0))), (1, ((-0.0010, 0), (-0.0003, 0.0003), (0, 0.0010))))
        for along, less in pairs]           # both ends are rounded by a millimetre
    body = loft([[(x * 0.953, y, z) for y, z in shrunk(side, 0.0012 + less)] for x, less in ends], paints.WHITE,
                floor=True)
    skin = loft([[(x, y, z) for y, z in (shrunk(side, less) if less else side)] for x, less in ends], paints.GLASS,
                floor=True)
    plate = block(0.0510, 0.0158, 0.2936, 0.2982, paints.WHITE, 0.0008, 0.0012, True).moved(0, 0.0074)
    gap = block(0.0488, 0.0130, 0.2920, 0.2940, paints.GREY).moved(0, 0.0074)      # the dark line under the plate
    pin = lathe([(0.0019, -0.0010), (0.0019, 0.0003), (0.0015, 0.0006), (0.0008, 0.0006), (0.0007, 0.0002)],
                paints.METAL, 14).turned("X", 31)
    stem = block(0.0080, 0.0150, 0.2500, 0.2670, paints.KNOB)
    return body + skin + plate + gap + stem + pin.moved(0, -0.0088, 0.2872)


def gust_lock():
    """The short black lever between the power levers, with a bar across both of them in front of its head and a yellow
    mark on top. OFF, the bar lies in front of the levers' take-off place (AOM 2, PDF page 326)."""
    head = block(0.0170, 0.0120, 0.3140, 0.3330, paints.KNOB, 0.0020, 0.0030, True)
    across = block(0.0640, 0.0100, 0.3180, 0.3320, paints.KNOB, 0.0015, 0.0020, True).moved(0, 0.0110)
    lip = block(0.0636, 0.0022, 0.3200, 0.3300, paints.METAL, 0.0005, 0.0, True).moved(0, 0.0049)
    spot = lathe([(0.0022, 0.3330), (0.0022, 0.3334)], paints.YELLOW, 10).moved(0, -0.0010)
    return total([arm(0.3150, 0.0065, 0.0100), head, across, lip, spot])
