"""The covers and shields that stand over switches: the fire buttons' red windows and the standby trims' shields."""
import math

from blender.panels import paints
from blender.panels.solids import Solid, block, lathe, level, loft, ring, total, tube

PIN = 0.0120         # how high the hinge pin of a fire button's cover lies over the panel


def fire_guard(width=0.0560, height=0.0460):
    """The cover of a fire button, hinged at its top edge: an orange-red frame that is open below, two hinge blocks
    with a bright pin between them, a dark red window and a pull tab with a hole (owner's photo of an overhead).
    Returns the frame and the window; both turn about the pin."""
    low, high, half = 0.0105, 0.0140, width / 2
    parts = []
    for way in (-1, 1):
        parts.append(block(0.0055, height, low, high, paints.LINE_RED, 0.0005, 0.0, True).moved(
            way * (half - 0.00275), -height / 2))
        parts.append(block(0.0150, 0.0085, 0.0060, high + 0.0020, paints.LINE_RED, 0.0010, 0.0010, True).moved(
            way * (half - 0.0075), -0.0010))
        parts.append(lathe([(0.0022, high + 0.0020), (0.0022, high + 0.0024), (0.0014, high + 0.0026)], paints.METAL,
                           10).moved(way * (half - 0.0075), -0.0010))
        washer = lathe([(0.0034, -0.0010), (0.0034, 0.0010)], paints.METAL, 12, True, True).turned("Y", 90)
        parts.append(washer.moved(way * (half - 0.0165), 0, PIN))
    parts.append(tube([(-half + 0.0140, 0, PIN), (half - 0.0140, 0, PIN)], 0.0018, paints.METAL, 10))
    tab = [(0.0085, 0.0010), (-0.0085, 0.0010), (-0.0032, -0.0082), (0.0, -0.0095), (0.0032, -0.0082)]
    hole = [(0.0032, -0.0010), (-0.0032, -0.0010), (-0.0014, -0.0046), (0.0, -0.0052), (0.0014, -0.0046)]
    tab, hole = tab[::-1], hole[::-1]
    parts.append(ring(tab, hole, low, high - 0.0010, paints.LINE_RED).moved(0, -height))
    parts.append(loft([level(hole, low), level(tab, low)], paints.LINE_RED, cap=False).moved(0, -height))
    pane = block(width - 0.0110, height - 0.0060, low - 0.0010, high - 0.0004, "LAMP_GLASS_RED", 0.0008, 0.0, True)
    return total(parts).moved(z=-PIN), pane.moved(0, -height / 2 - 0.0030, -PIN)


def trim_shield(width=0.0290, height=0.0290, cheeks=0.0):
    """The black shield that stands upright in front of a standby trim switch, its top arched, its edge white. It has
    two side cheeks of a length that slope down to the rear, if given (photos 031 and 035 and three more)."""
    half, thick, arch = width / 2, 0.0011, []
    for i in range(9):
        angle = math.radians(180 * i / 8)
        arch.append((half * math.cos(angle), height - 0.0070 + 0.0070 * math.sin(angle)))
    outline = [(half, 0.0)] + arch + [(-half, 0.0)]
    rings = [[(x, -way * thick, z) for x, z in outline] for way in (-1, 1)]
    solid = loft(rings, [paints.WHITE, paints.KNOB])
    count = len(outline)
    solid = solid + Solid(rings[0], [tuple(reversed(range(count)))], [paints.KNOB])
    if cheeks:
        for way in (-1, 1):
            side = [(0.0, 0.0), (0.0, height * 0.72), (-cheeks * 0.45, height * 0.30), (-cheeks, 0.0060),
                    (-cheeks, 0.0)]
            plates = [[(way * half + x, y, z) for y, z in side] for x in (-thick, thick)]
            solid = solid + loft(plates, paints.KNOB, floor=True)
            for one, other in zip(side[1:], side[2:]):       # the worn, bright upper edge
                edge = [(way * half + x, y, z + 0.0002) for (y, z), across in ((one, (-1, 1)), (other, (1, -1)))
                        for x in (a * thick for a in across)]
                solid = solid + Solid(edge, [(3, 2, 1, 0)], [paints.WHITE])
    return solid
