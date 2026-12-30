"""Everything that is turned: selectors, dimmers, tuning knobs and trim wheels.

Each is drawn with its pointer at the top, in its own axes, standing on the panel at z = 0.
"""
import math

from blender.panels import paints
from blender.panels.solids import block, fluted, lathe, loft, level, prism, circle, shrunk


def selector(radius=0.0110, height=0.0215):
    """A large selector: a round skirt under a flat grip, with a white line over its edge (photo 036)."""
    skirt = lathe([(radius * 1.15, 0.0), (radius * 1.15, 0.0035), (radius, 0.0060)], paints.KNOB, 24)
    outline = []
    for i in range(20):
        angle = 2 * math.pi * i / 20
        x, y = radius * math.cos(angle), radius * math.sin(angle)
        outline.append((max(-radius * 0.52, min(radius * 0.52, x)), y))
    grip = loft([level(outline, 0.0060), level(outline, height - 0.003),
                 level([(x * 0.82, y * 0.90) for x, y in outline], height)], paints.KNOB)
    mark = block(0.0012, radius * 1.55, 0.0, 0.0003, paints.WHITE).moved(0, radius * 0.08, height)
    edge = block(0.0012, height - 0.006, 0.0, 0.0004, paints.WHITE).turned("X", -90)
    return skirt + grip + mark + edge.moved(0, radius, (height + 0.003) / 2)


def dimmer(radius=0.0092, height=0.022):
    """A fluted brightness knob with a white ring round its skirt."""
    body = fluted([(radius, 0.0010), (radius, height - 0.002), (radius * 0.86, height)], paints.KNOB, 10, 0.0008)
    foot = lathe([(radius * 1.12, 0.0), (radius * 1.12, 0.0022), (radius * 1.06, 0.0028), (radius, 0.0034)],
                 [paints.KNOB, paints.WHITE, paints.KNOB, paints.KNOB], 24)
    return foot + body + block(0.0009, radius * 0.9, 0.0, 0.0003, paints.WHITE).moved(0, radius * 0.45, height)


def handle(radius=0.0112, height=0.0420):
    """The long tapering grip of the dimmer in the middle of the overhead, on a bare shaft (owner's photo)."""
    shaft = lathe([(0.0040, 0.0), (0.0040, 0.0085)], paints.METAL, 14, False)
    outline = [(x * radius, y * radius) for x, y in circle(1.0, 8)]
    grip = loft([level(outline, 0.0080), level([(x * 1.06, y * 1.06) for x, y in outline], 0.0130),
                 level([(x * 0.86, y * 0.86) for x, y in outline], height - 0.0020),
                 level([(x * 0.76, y * 0.76) for x, y in outline], height)], paints.KNOB, floor=True)
    return shaft + grip + block(0.0010, radius * 0.72, 0.0, 0.0003, paints.WHITE).moved(0, radius * 0.36, height)


def inner(radius=0.0055, low=0.0205, height=0.036):
    """The thinner knob that stands on a larger one."""
    body = fluted([(radius, low), (radius, height - 0.001), (radius * 0.86, height)], paints.KNOB, 9, 0.0005)
    return body + block(0.0007, radius * 0.9, 0.0, 0.0003, paints.WHITE).moved(0, radius * 0.4, height)


def tuning(radius=0.0062, height=0.016, ring=None):
    """A small knob of the guidance panel; `ring` paints a circle round its face."""
    body = fluted([(radius, 0.0), (radius, height - 0.0012), (radius * 0.9, height)], paints.KNOB, 12, 0.0004)
    if ring:
        outer, inside = circle(radius * 0.88, 24), circle(radius * 0.70, 24)
        body = body + loft([level(outer, height), level(outer, height + 0.0003), level(inside, height + 0.0003)],
                           ring, cap=False)
    return body


def outer(radius=0.0090, height=0.0075):
    """The ring under a small knob, with a pointer nose."""
    body = lathe([(radius, 0.0), (radius, height - 0.001), (radius * 0.9, height)], paints.KNOB, 24)
    nose = prism([(0.0016, radius * 0.9), (0.0, radius * 1.35), (-0.0016, radius * 0.9)], 0.0, height * 0.7,
                 paints.KNOB)
    return body + nose + block(0.0006, radius * 0.40, 0.0, 0.0002, paints.WHITE).moved(0, radius * 1.05, height * 0.7)


def plain(radius=0.0072, height=0.012, paint=paints.GREY):
    """A smooth knob without a mark."""
    return lathe([(radius, 0.0), (radius, height - 0.0015), (radius * 0.85, height)], paint, 24)


def pointer(radius=0.0050, height=0.014):
    """A slim selector with a pinched grip, as on the source selectors in front of the levers (photo 035)."""
    foot = lathe([(radius * 1.35, 0.0), (radius * 1.35, 0.0045), (radius * 1.2, 0.0060)], paints.KNOB, 18)
    grip = block(radius * 0.95, radius * 2.7, 0.0060, height, paints.KNOB, 0.0008, 0.0018)
    return foot + grip + block(0.0009, radius * 2.1, 0.0, 0.0003, paints.WHITE).moved(0, 0, height)


def small(radius=0.0034, height=0.009):
    """A volume knob of the audio panel, with a white dot at its edge."""
    body = lathe([(radius, 0.0), (radius, height - 0.001), (radius * 0.8, height)], paints.KNOB, 12)
    return body + block(0.0007, radius * 1.1, 0.0, 0.0002, paints.WHITE).moved(0, radius * 0.35, height)


def trim_wheel(radius=0.0122, height=0.027):
    """The rudder trim knob: a tall grip with shallow facets (photo 035)."""
    outline = [((radius - 0.0012 * (i % 3 == 0)) * math.cos(math.pi * i / 12),
                (radius - 0.0012 * (i % 3 == 0)) * math.sin(math.pi * i / 12)) for i in range(24)]
    body = loft([level(outline, 0.001), level(outline, height - 0.002), level(shrunk(outline, 0.0018), height)],
                paints.KNOB)
    return body + block(0.0012, radius * 0.7, 0.0, 0.0003, paints.WHITE).moved(0, radius * 0.55, height)
