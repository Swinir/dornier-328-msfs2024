"""The baggage compartment behind the cabin: its lamps, the net across it, and its rear wall.

Round lining with a joint, two lamps in the ceiling and the round rear wall with eight ribs and a pipe: photo of a
stripped 328-100 (.local/parts/research/photos_inside/cabin.md). In service the rear wall may have a cover. That there
is a net is in the manual's layout and in the plan; how it looks and where the rear wall stands are estimates."""
import math

from mathutils import Vector

from blender.cabin import section
from blender.cabin.lining import joint
from blender.cabin.parts import Parts
from blender.cabin.places import HOLD, NET, RAISED

STRAP = 0.022


def net(into):
    """Straps up and across, each seen from both sides, hung on the lining by small fittings."""
    parts, low = Parts(), RAISED + 0.03
    count, half = 11, 0.90
    for i in range(count):
        x = half * (2 * i / (count - 1) - 1)
        top = section.ceiling(NET, x) - 0.03
        bottom = low if abs(x) < section.half_width(NET, low) - 0.02 else None
        if bottom is None:  # beside the floor the strap ends where the lining curves in
            heights = [low + 0.01 * k for k in range(130)]
            bottom = next(z for z in heights if section.half_width(NET, z) - 0.02 > abs(x))
        for way in (-1, 1):
            y = -NET + way * 0.001
            parts.face([(x - STRAP / 2, y, bottom), (x + STRAP / 2, y, bottom), (x + STRAP / 2, y, top),
                        (x - STRAP / 2, y, top)], (0, way, 0), "ORANGE")
    for i in range(9):
        z = low + 0.02 + i * 0.19
        if z > section.ceiling(NET, 0) - 0.06:
            break
        wide = section.half_width(NET, z) - 0.02
        for way in (-1, 1):
            parts.face([(-wide, -NET + way * 0.002, z - STRAP / 2), (wide, -NET + way * 0.002, z - STRAP / 2),
                        (wide, -NET + way * 0.002, z + STRAP / 2), (-wide, -NET + way * 0.002, z + STRAP / 2)],
                       (0, way, 0), "ORANGE")
        for side in (-1, 1):
            parts.box((side * (wide + 0.010), -NET, z), (0.030, 0.030, 0.036), "STEEL")
    parts.made("CABIN_HOLD_NET", into)


def lamps(into):
    """Two sunk lamps in the ceiling, and the strip over the joint between the two shells of the lining."""
    parts, lamp = Parts(), Parts()
    for back in (14.250, 15.300):
        z = section.ceiling(back, 0.06)
        parts.box((0.0, -back, z - 0.002), (0.130, 0.200, 0.016), "PLASTIC_WHITE")
        lamp.box((0.0, -back, z - 0.011), (0.080, 0.130, 0.004), "LIGHT_WHITE")
    for side in (-1, 1):
        joint(parts, 15.440, 0.0, 1.9, side, wide=0.040)
    parts.made("CABIN_HOLD_FITTINGS", into)
    lamp.made("CABIN_HOLD_LIGHT", into)


def rear_wall(into):
    """The round bulkhead: padded fields between eight ribs, a light edge and a pipe in the middle."""
    parts, back, points, inner = Parts(), HOLD[1], [], []
    for i in range(32):
        angle = math.tau * i / 32
        point, out = section.at_angle(back, angle if angle <= math.pi else angle - math.tau)
        points.append(point + out * 0.004)
        inner.append(point - out * 0.045 + Vector((0, 0.012, 0)))
    parts.band([*points, points[0]], [*inner, inner[0]], (0, 1, 0), "TRIM_LIGHT")
    middle = sum(points, Vector()) / len(points)
    for i in range(8):
        far, wide = inner[i * 4], (inner[i * 4 + 1] - inner[i * 4 - 1]).normalized() * 0.018
        hub = middle + (far - middle).normalized() * 0.14
        parts.face([far - wide + Vector((0, 0.004, 0)), far + wide + Vector((0, 0.004, 0)),
                    hub + wide + Vector((0, 0.030, 0)), hub - wide + Vector((0, 0.030, 0))], (0, 1, 0), "BARE_METAL")
        field = [inner[(i * 4 + k) % 32] for k in range(5)]
        parts.band(field, [middle + (point - middle) * 0.16 + Vector((0, 0.018, 0)) for point in field], (0, 1, 0),
                   "PANEL")
    parts.turned([(0.150, 0.0), (0.150, 0.034), (0.052, 0.036), (0.052, 0.076), (0.040, 0.076), (0.040, 0.038),
                  (0.0, 0.038)], middle, (0, 1, 0), "BARE_METAL", 16)
    parts.made("CABIN_HOLD_REAR_WALL", into)


def build(into):
    lamps(into)
    net(into)
    rear_wall(into)
