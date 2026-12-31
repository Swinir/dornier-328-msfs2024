"""The floors: the sunken aisle, the platforms the seats stand on, the entrance and the service area, the baggage
compartment's floor, and the plates at the sills of the doors."""
from mathutils import Vector

from blender.body import openings, surface
from blender.cabin import section
from blender.cabin.parts import Parts
from blender.cabin.places import (AISLE, AISLE_FLOOR, ARMS_LEFT, ARMS_RIGHT, FRONT, GALLEY, HOLD, HOLD_FLOOR, LAVATORY,
                                  PLATFORM, RAISED, REAR, SEAT_DEPTH, SEATS_LAST, SEATS_LEFT, SEATS_RIGHT, STEP,
                                  WINDBREAK)
from blender.cabin.seats import RAIL

UP = Vector((0, 0, 1))
SILL_DEPTH = 0.063  # so far inside the skin the sill plates begin: just behind the body's door frames


def edge(start, end, z, side, step=0.55):
    """The line where a floor meets the lining on one side."""
    count = max(1, round((end - start) / step))
    backs = [start + (end - start) * i / count for i in range(count + 1)]
    return [(side * (section.half_width(back, z) + 0.006), -back, z) for back in backs]


def area(parts, start, end, z, left, right, material):
    """A piece of floor. `left` and `right` are its sides' x, or None where it runs to the lining."""
    lines = []
    for side, x in ((-1, left), (1, right)):
        line = edge(start, end, z, side)
        lines.append(line if x is None else [(x, y, z) for _, y, _ in line])
    parts.band(*lines, UP, material)


def step(parts, x, start, end, towards):
    """The edge of a platform beside the aisle: a dark strip with a bright one on its edge."""
    count = max(1, round((end - start) / 2.6))
    for i in range(count):
        one, other = (start + (end - start) * k / count for k in (i, i + 1))
        parts.face([(x, -one, AISLE_FLOOR), (x, -other, AISLE_FLOOR), (x, -other, PLATFORM), (x, -one, PLATFORM)],
                   (towards, 0, 0), "PLASTIC_BLACK")
        lines = [[(x + towards * across, -back, PLATFORM + 0.003) for back in (one, other)]
                 for across in (0.002, -0.010, -0.034)]
        parts.band(lines[0], lines[1], UP, "BARE_METAL")
        parts.band(lines[1], lines[2], UP, "PLASTIC_BLACK")
        parts.band(lines[0], [(a, b, c - 0.012) for a, b, c in lines[0]], (towards, 0, 0), "BARE_METAL")


def rail(parts, x, start, end):
    """The rail in the floor that holds the inner legs of the seats: bright, with a dark groove along its middle.
    Operating manual 2, 02-04-00 page 1; its width is an estimate."""
    count = max(1, round((end - start) / 2.6))
    ends = [-(start + (end - start) * i / count) for i in range(count + 1)]
    lines = [[(x + across, y, PLATFORM + 0.0025) for y in ends] for across in (-0.019, -0.006, 0.006, 0.019)]
    for one, other, material in zip(lines, lines[1:], ("BARE_METAL", "BLACK", "BARE_METAL")):
        parts.band(one, other, UP, material)


def skirting(parts, start, end, side):
    """The dark strip at the foot of the side wall."""
    lines = [[(side * (section.half_width(back, z) - 0.012), y, z) for back, (_, y, _) in
              ((-point[1], point) for point in edge(start, end, z, side))] for z in (PLATFORM, PLATFORM + 0.045,
                                                                                  PLATFORM + 0.090)]
    for one, other in zip(lines, lines[1:]):
        parts.band(one, other, (-side, 0, 0), "FABRIC")
    for number in range(int((end - start) / 1.575)):  # louvres for the returning air, one field for two rows
        back = start + 0.90 + 1.575 * number
        for z in (PLATFORM + 0.052, PLATFORM + 0.066, PLATFORM + 0.080):
            x = side * (section.half_width(back, z) - 0.018)
            parts.lid((x, -back, z), (0.006, 0.260, 0.006), "BLACK", (side, 0, 0))


def sill(parts, name, z, wide, material="BARE_METAL"):
    """A door's sill plate: a shallow ramp from the inner edge of the body's door frame down to the floor."""
    side, front, rear, _, bottom, _ = openings.DOORS[name]
    count, outer = 3, []
    for i in range(count + 1):
        back = front + 0.004 + (rear - front - 0.008) * i / count
        place = surface.at_height(back, bottom, side)
        point = surface.place(*place) - surface.facing(*place) * SILL_DEPTH
        outer.append((point.x, -back, max(point.z - 0.003, z)))
    inner = [(x - side * wide, y, z) for x, y, _ in outer]
    parts.band(outer, inner, UP, material)
    parts.band(outer, [(x - side * 0.045, y, z - 0.040) for x, y, z in outer], (side, 0, 0), material)


def platform(parts):
    """The front of the step in the baggage compartment: white, with two open bays, and a closed field at the left."""
    def piece(low, high, left, right):
        lines = [[(x if x is not None else side * (section.half_width(STEP, z) + 0.006), -STEP, z)
                  for z in (low, (low + high) / 2, high)] for side, x in ((-1, left), (1, right))]
        parts.band(*lines, (0, 1, 0), "PLASTIC_WHITE")
    low, high = HOLD_FLOOR + 0.045, RAISED - 0.040
    bays = ((-0.280, 0.110), (0.150, 0.540))
    piece(HOLD_FLOOR - 0.01, low, None, None)
    piece(high, RAISED, None, None)
    for left, right in ((None, bays[0][0]), (bays[0][1], bays[1][0]), (bays[1][1], None)):
        piece(low, high, left, right)
    y0, y1 = -STEP, -STEP - 0.350
    for left, right in bays:
        parts.face([(left, y1, low), (right, y1, low), (right, y1, high), (left, y1, high)], (0, 1, 0), "PANEL_DARK")
        for z, way in ((low, 1), (high, -1)):
            parts.face([(left, y0, z), (right, y0, z), (right, y1, z), (left, y1, z)], (0, 0, way), "PANEL_DARK")
        for x, way in ((left, 1), (right, -1)):
            parts.face([(x, y0, low), (x, y1, low), (x, y1, high), (x, y0, high)], (way, 0, 0), "PANEL_DARK")
    parts.box((-0.440, -STEP + 0.002, (low + high) / 2), (0.220, 0.004, 0.200), "TRIM_LIGHT")


def build(into):
    left, right = AISLE
    low, high = Parts(), Parts()
    area(low, FRONT, WINDBREAK[0], AISLE_FLOOR, None, right, "LEVER_GREY")
    low.box(((left + right) / 2, -WINDBREAK[0], AISLE_FLOOR), (right - left, 0.030, 0.006), "BARE_METAL")
    area(low, WINDBREAK[0], SEATS_LAST - 0.03, AISLE_FLOOR, left, right, "CARPET")
    area(low, GALLEY[0], LAVATORY, AISLE_FLOOR, right, None, "CARPET")
    area(low, LAVATORY, REAR, AISLE_FLOOR, right, None, "CARPET")
    area(high, FRONT, GALLEY[0], PLATFORM, right, None, "CARPET")
    area(high, WINDBREAK[0], REAR, PLATFORM, None, left, "CARPET")
    area(high, SEATS_LAST - 0.03, REAR, PLATFORM, left, right, "CARPET")
    step(high, right, FRONT, GALLEY[0], -1)
    step(high, left, WINDBREAK[1], SEATS_LAST - 0.03, 1)
    step(high, right, SEATS_LAST - 0.03, REAR, 1)
    rail(high, ARMS_RIGHT[0] + RAIL, SEATS_RIGHT[0] - 0.10, SEATS_RIGHT[-1] + SEAT_DEPTH + 0.10)
    rail(high, ARMS_LEFT[0] - RAIL, SEATS_LEFT[0] - 0.10, SEATS_LEFT[-1] + SEAT_DEPTH + 0.10)
    high.face([(left, -SEATS_LAST + 0.03, AISLE_FLOOR), (right, -SEATS_LAST + 0.03, AISLE_FLOOR),
               (right, -SEATS_LAST + 0.03, PLATFORM), (left, -SEATS_LAST + 0.03, PLATFORM)], (0, 1, 0), "PLASTIC_GREY")
    sill(low, "ENTRANCE", AISLE_FLOOR + 0.003, 0.22)
    sill(low, "SERVICE", AISLE_FLOOR + 0.003, 0.16)
    foot = Parts()
    skirting(foot, FRONT, GALLEY[0], 1)
    skirting(foot, WINDBREAK[1], REAR, -1)
    foot.made("CABIN_SKIRTING", into, detail=1)
    low.made("CABIN_FLOOR", into)
    high.made("CABIN_PLATFORMS", into)
    hold = Parts()
    area(hold, HOLD[0], STEP, HOLD_FLOOR, None, None, "PANEL")
    area(hold, STEP, HOLD[1], RAISED, None, None, "PANEL")
    platform(hold)
    sill(hold, "CARGO", HOLD_FLOOR + 0.003, 0.16)
    hold.made("CABIN_HOLD_FLOOR", into)
