"""Where each place of the painted skin lies on the two livery sheets, so that a livery is a flat picture.

Places are in the aircraft's axes in Blender: x to the right wing, y forward from the nose (so negative), z above the
row of cabin windows, in metres. A result is (u, v) from 0 to 1, v upwards.

PAINT_BODY: the body unrolled, 16 m by 16 m. The rear half lies above the front half. In each half the belly's
middle line is the lower and upper edge and the top line runs through the middle: the left side is below it, the
right side above it, the nose to the left.
PAINT_WINGS: 16.4 m by 16.4 m of flat views, in the boxes of ZONES: (left, bottom, width, height) in metres.
"""
import math

BODY, WINGS = 16.0, 16.4
HALF = 10.65       # behind the nose: where the body's strip is cut in two
GIRTH = 7.9        # metres kept free for the way round the body
ZONES = {
    "wing left top": (0.1, 0.1, 10.8, 2.5), "wing left bottom": (0.1, 2.7, 10.8, 2.5),
    "wing right top": (0.1, 5.3, 10.8, 2.5), "wing right bottom": (0.1, 7.9, 10.8, 2.5),
    "tailplane left top": (11.0, 0.1, 3.5, 1.75), "tailplane left bottom": (11.0, 1.95, 3.5, 1.75),
    "tailplane right top": (11.0, 3.8, 3.5, 1.75), "tailplane right bottom": (11.0, 5.65, 3.5, 1.75),
    "fin left": (11.0, 7.5, 5.3, 4.4), "fin right": (11.0, 12.0, 5.3, 4.3),
    "dorsal left": (0.1, 10.5, 5.3, 1.3), "dorsal right": (5.5, 10.5, 5.3, 1.3),
    "nacelle left": (0.1, 11.9, 5.3, 4.4), "nacelle right": (5.5, 11.9, 5.3, 4.4),
    "small parts": (14.6, 0.1, 1.7, 7.3),
}


def body(place, middle=-0.24, rear=None):
    """The livery sheet's place for a point of the body, by its angle round the line x = 0, z = middle.
    `rear` says which half a face belongs to when it touches the cut."""
    x, y, z = place
    back = -y
    rear = back > HALF if rear is None else rear
    turn = math.atan2(x, z - middle) / math.tau + 0.5  # 0 and 1 at the belly, below 0.5 on the left
    along = back - (HALF if rear else 0.0)
    return (0.2 + along) / BODY, ((8.05 if rear else 0.05) + turn * GIRTH) / BODY


def wing(point, zone):
    """The place on the wings' livery sheet for a point of a wing, nose up in all four boxes. `zone` is "top" or
    "bottom", and each is drawn as seen from there, so that lettering on the sheet is not mirrored on the aircraft:
    the left wing's top and the right wing's underside have the tip at the box's left."""
    x, y, _ = point
    name = "wing %s %s" % ("left" if x < 0 else "right", zone)
    across = abs(x) + 0.15
    if (x < 0) == (zone == "top"):
        across = ZONES[name][2] - across
    return flat(name, across, min(2.5, 10.03 + y))  # only the nose inside the body reaches further


def flat(zone, across, up):
    """The wings sheet's place for a point (metres from the zone's lower left corner)."""
    left, bottom, width, height = ZONES[zone]
    if not (-0.01 <= across <= width + 0.01 and -0.01 <= up <= height + 0.01):
        raise ValueError("%s: (%.2f, %.2f) is outside its %.2f by %.2f m" % (zone, across, up, width, height))
    return (left + across) / WINGS, (bottom + up) / WINGS
