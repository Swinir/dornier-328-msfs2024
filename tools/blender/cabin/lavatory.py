"""The lavatory behind the service door, with its folding door and its inside.

Its place is from the support sheet's plan. The inside is after a photo of a 328-110 built in 1999 (toilet on a box at
the outer side, on the rear wall a mirror with cut corners over a basin, small doors, a slanted panel with signs, a
light strip), the door and its handle after photos of others (.local/parts/research/photos_inside). All sizes are
read off, about 5 cm. That the door folds outwards about its outer edge is seen in one photo."""
import math

from mathutils import Vector

from blender import kit
from blender.cabin import section
from blender.cabin.parts import Parts, soft
from blender.cabin.places import AISLE_FLOOR, LAVATORY, LAVATORY_SIDE, REAR

FOOT, SIDE = AISLE_FLOOR - 0.01, LAVATORY_SIDE
WHITE, LIGHT, METAL, GREY = "PLASTIC_WHITE", "TRIM_LIGHT", "BARE_METAL", "PLASTIC_GREY"
DOOR = (0.300, 0.740, AISLE_FLOOR + 0.020, 0.530)  # the opening: left, right, bottom, top
THICK, LEAF = 0.025, 0.022
BACK, CUPBOARD = REAR - 0.025, REAR - 0.145        # the rear wall's face, and that of the cupboards on it
CORNER, BOX = 0.700, 0.720                         # where cupboards and the toilet's box begin
SEAT = -0.640


def shell(parts):
    """The walls from both sides, and the frame of the door."""
    cut, (left, right, low, high) = 0.050, DOOR
    for back, ahead in ((LAVATORY, 1), (LAVATORY + THICK, -1)):
        y, inner = -back, SIDE + (cut if ahead > 0 else 0.020)
        xs = [inner + (right - inner) * i / 5 for i in range(6)]
        parts.wall(back, right, FOOT, 1.0, 1, ahead, WHITE)
        parts.band([(x, y, high) for x in xs], [(x, y, section.ceiling(back, x) + 0.010) for x in xs], (0, ahead, 0),
                   WHITE)
        parts.face([(inner, y, FOOT), (left, y, FOOT), (left, y, high), (inner, y, high)], (0, ahead, 0), WHITE)
    top = section.ceiling(LAVATORY, SIDE) + 0.010
    for one, other, way in (((SIDE + cut, LAVATORY), (SIDE, LAVATORY + cut), (-1, 1, 0)),
                            ((SIDE, LAVATORY + cut), (SIDE, REAR), (-1, 0, 0)),
                            ((SIDE + 0.020, LAVATORY + THICK), (SIDE + 0.020, REAR), (1, 0, 0))):
        parts.face([(one[0], -one[1], FOOT), (other[0], -other[1], FOOT), (other[0], -other[1], top),
                    (one[0], -one[1], top)], way, WHITE)
    y = -LAVATORY - THICK / 2 + 0.002
    for x in (left - 0.006, right + 0.006):
        parts.box((x, y, (low + high) / 2), (0.012, THICK + 0.010, high - low + 0.024), METAL)
    for z in (low - 0.006, high + 0.006):
        parts.box(((left + right) / 2, y, z), (right - left, THICK + 0.010, 0.012), METAL)
    parts.box((SIDE + 0.092, -LAVATORY + 0.006, 0.070), (0.050, 0.012, 0.095), METAL)  # the ashtray, a plate over it
    parts.box((SIDE + 0.092, -LAVATORY + 0.001, 0.160), (0.045, 0.002, 0.045), GREY)


def door(into):
    """Two halves: the outer one turns about the frame's outer edge, the other hangs on it and folds back."""
    left, right, low, high = DOOR
    middle, front = (left + right) / 2, -LAVATORY
    first, second = Parts(), Parts()
    for parts, one, other in ((first, middle + 0.001, right - 0.003), (second, left + 0.003, middle - 0.001)):
        size = (other - one, LEAF, high - low - 0.008)
        parts.box(((one + other) / 2, front - LEAF / 2, (low + high) / 2), size, LIGHT)
    ring = soft([(left + 0.030, -0.180), (left + 0.095, -0.180), (left + 0.095, -0.040), (left + 0.030, -0.040)], 0.012)
    for y, way in ((front, 1), (front - LEAF, -1)):
        second.plate([(x, y, z) for x, z in ring], (0, way * 0.003, 0), GREY)
        second.box((left + 0.0625, y + way * 0.0035, -0.110), (0.036, 0.001, 0.100), "BLACK")
    second.box((left + 0.0625, front + 0.001, 0.020), (0.040, 0.002, 0.016), LIGHT)
    second.box((left + 0.060, front - LEAF - 0.004, 0.060), (0.045, 0.008, 0.014), METAL)
    first.box(((middle + right) / 2, front + 0.0015, -0.880), (0.140, 0.003, 0.090), GREY)  # air grille
    hinge = Vector((right, front, 0.0))
    outer = first.made("CABIN_DOOR_LAVATORY", into, at=hinge)
    kit.moves(outer, "DOOR_LAVATORY", [(0, {}), (100, {"turn": ((0, 0, 1), -84)})])
    second.points = [Vector(point) - hinge for point in second.points]
    inner = second.made("CABIN_DOOR_LAVATORY_FOLD", into, outer, (middle - right, -LEAF, 0.0))
    kit.moves(inner, "DOOR_LAVATORY", [(0, {}), (50, {"turn": ((0, 0, 1), 84)}), (100, {"turn": ((0, 0, 1), 168)})])


def toilet(parts):
    start, end = -LAVATORY - THICK, -BACK
    rim = ((BOX + 0.018, SEAT), (BOX + 0.005, SEAT - 0.005), (BOX, SEAT - 0.018), (BOX, FOOT))
    for (x0, z0), (x1, z1) in zip(rim, rim[1:]):
        parts.face([(x0, start, z0), (x0, end, z0), (x1, end, z1), (x1, start, z1)], (-1, 0, 0.5), WHITE)
    ys = [start + (end - start) * i / 3 for i in range(4)]
    parts.band([(rim[0][0], y, SEAT) for y in ys], [(section.half_width(-y, SEAT) + 0.006, y, SEAT) for y in ys],
               (0, 0, 1), WHITE)
    spot = (0.715, -LAVATORY - 0.385, 0.0)
    parts.turned([(0.118, FOOT), (0.165, SEAT - 0.140), (0.186, SEAT - 0.010), (0.190, SEAT + 0.006)], spot, (0, 0, 1),
                 WHITE, 20)
    parts.turned([(0.198, SEAT + 0.008), (0.206, SEAT + 0.014), (0.206, SEAT + 0.030), (0.196, SEAT + 0.042),
                  (0.150, SEAT + 0.048), (0.0, SEAT + 0.050)], spot, (0, 0, 1), WHITE, 20)
    back = LAVATORY + 0.330  # on the side wall: the button, a plate and a red mark
    for z, wide, high, deep, material in ((-0.290, 0.075, 0.075, 0.008, WHITE), (-0.170, 0.095, 0.042, 0.003, GREY)):
        point, out = section.at_angle(back, section.angle_at(back, z, 1))
        up = out.cross(Vector((0, 1, 0)))
        corners, size = [(-1, -1), (1, -1), (1, 1), (-1, 1)], 0.026 if material == WHITE else 0.014
        parts.plate([point + Vector((0, a * wide / 2, 0)) + up * b * high / 2 for a, b in corners], -out * deep,
                    material)
        parts.plate([point + Vector((0, a * size, 0)) + up * b * size for a, b in corners], -out * (deep + 0.003),
                    LIGHT if material == WHITE else "RED")


def basin(parts):
    """The shelf with its bowl, tap and soap."""
    middle, z, count = Vector((0.400, -BACK + 0.110, 0)), -0.215, 24
    outer, rim = [], []
    for i in range(count):
        turn = math.tau * i / count
        way = Vector((math.cos(turn), math.sin(turn), 0))
        rim.append(middle + Vector((way.x * 0.130, way.y * 0.075, z)))
        reach = min((CORNER + 0.02 - middle.x if way.x > 0 else middle.x - SIDE - 0.020) / max(abs(way.x), 1e-6),
                    (0.175 if way.y > 0 else 0.110) / max(abs(way.y), 1e-6))
        outer.append(middle + way * reach + Vector((0, 0, z)))
    for x in (SIDE + 0.020, CORNER + 0.020):  # the shelf has square corners in front
        corner = Vector((x, -BACK + 0.285, z))
        outer[min(range(count), key=lambda i: (outer[i] - corner).length)] = corner
    rings = [outer, rim]
    for share, deep in ((0.85, 0.045), (0.40, 0.075)):
        spots = [middle + (point - middle) * share for point in rim]
        rings.append([Vector((spot.x, spot.y, z - deep)) for spot in spots])
    for one, other in zip(rings, rings[1:]):
        parts.band([*one, one[0]], [*other, other[0]], (0, 0, 1), LIGHT)
    parts.face(rings[-1], (0, 0, 1), METAL)
    y = -BACK + 0.285
    parts.face([(SIDE + 0.020, y, z), (CORNER + 0.02, y, z), (CORNER + 0.02, y, z - 0.035),
                (SIDE + 0.020, y, z - 0.035)], (0, 1, 0), LIGHT)
    parts.face([(SIDE + 0.020, y, z - 0.035), (CORNER + 0.02, y, z - 0.035), (CORNER + 0.02, -CUPBOARD, z - 0.035),
                (SIDE + 0.020, -CUPBOARD, z - 0.035)], (0, 0, -1), LIGHT)
    parts.box((0.400, -BACK + 0.020, z + 0.020), (0.050, 0.036, 0.040), "CHROME")
    parts.box((0.400, -BACK + 0.060, z + 0.036), (0.026, 0.080, 0.014), "CHROME")
    parts.turned([(0.016, 0.0), (0.016, 0.045), (0.006, 0.055), (0.006, 0.075), (0.0, 0.075)],
                 (0.560, -BACK + 0.035, z), (0, 0, 1), "CHROME", 8)


def rear_wall(parts):
    """The mirror over the shelf, the slanted panel with the signs, the cupboards and the paper holder."""
    y, near = -BACK, -CUPBOARD
    parts.wall(BACK, SIDE + 0.020, -0.260, 1.0, 1, 1, WHITE)
    parts.face([(SIDE + 0.020, near, FOOT), (BOX, near, FOOT), (BOX, near, SEAT), (SIDE + 0.020, near, SEAT)],
               (0, 1, 0), WHITE)
    parts.face([(SIDE + 0.020, near, SEAT), (CORNER, near, SEAT), (CORNER, near, -0.245), (SIDE + 0.020, near, -0.245)],
               (0, 1, 0), WHITE)
    parts.wall(CUPBOARD, CORNER, SEAT, 1.0, 1, 1, WHITE)
    parts.face([(CORNER, near, 0.060), (CORNER, y, 0.060), (CORNER, y, section.ceiling(BACK, CORNER) + 0.01),
                (CORNER, near, section.ceiling(CUPBOARD, CORNER) + 0.01)], (-1, 0, 0), WHITE)
    slant = [(CORNER, near, -0.215), (0.600, y, -0.215), (0.640, y, 0.060), (CORNER, near, 0.060)]
    parts.face(slant, (-1, 1, 0), LIGHT)
    parts.face([(CORNER, near, 0.060), (0.640, y, 0.060), (CORNER, y, 0.060)], (0, 0, 1), WHITE)
    a, b, _, d = (Vector(point) for point in slant)
    for high, size, material in ((0.72, 0.30, GREY), (0.30, 0.42, WHITE)):
        middle, across, up = (a + b) / 2 + (d - a) * high, (b - a) * 0.36, (d - a) * size / 2
        out = across.cross(up).normalized()
        out = out if out.y > 0 else -out
        for wide, tall, deep, look in ((1, 1, 0.003, material), (0.3, 0.4, 0.0045, "RED")):
            one, other = across * wide, up * tall
            parts.cap([middle - one - other, middle + one - other, middle + one + other, middle - one + other],
                      out * deep, look)
    for grow, deep, material in ((0.024, 0.012, WHITE), (0.0, 0.014, "CHROME")):
        line = [(0.215 - grow, -0.105 - grow), (0.560 + grow / 2, -0.105 - grow), (0.625 + grow, -0.020 - grow / 2),
                (0.665 + grow, 0.330 + grow / 2), (0.520 + grow / 2, 0.590 + grow), (0.215 - grow, 0.640 + grow)]
        parts.cap([(x, y, z) for x, z in line], (0, deep, 0), material)
    doors = (((0.210, 0.440, -0.960, -0.300), (0.395, -0.560)), ((0.570, 0.700, -0.580, -0.330), (0.670, -0.430)),
             ((0.745, 0.880, 0.060, 0.360), (0.770, 0.110)), ((0.760, 0.960, -0.580, -0.330), (0.790, -0.430)))
    for (left, right, low, high), (x, z) in doors:
        rim = soft([(left, low), (right, low), (right, high), (left, high)], 0.018, 2)
        parts.cap([(across, near, up) for across, up in rim], (0, 0.005, 0), LIGHT)
        parts.box((x, near + 0.0065, z), (0.034, 0.003, 0.028), GREY)
    parts.box((0.505, near + 0.002, -0.365), (0.105, 0.004, 0.100), GREY)  # the paper, half sunk
    parts.turned([(0.0, -0.045), (0.036, -0.045), (0.036, 0.045), (0.0, 0.045)], (0.505, near + 0.012, -0.370),
                 (1, 0, 0), WHITE, 12)


def light(into):
    """The strip in its housing along the side wall, near the ceiling."""
    house, lamp, start, end = Parts(), Parts(), -LAVATORY - THICK, -CUPBOARD
    place, out = section.at_angle(LAVATORY + 0.4, section.angle_at(LAVATORY + 0.4, 0.420, 1))
    down = Vector((out.z, 0, -out.x))
    near, far = place - down * 0.075, place + down * 0.075
    edge = [near + out * 0.02, near - out * 0.050, far - out * 0.030, far + out * 0.02]
    for one, other, way in zip(edge, edge[1:], (-down, -out, down)):
        house.face([(p.x, y, p.z) for p, y in ((one, start), (one, end), (other, end), (other, start))], way, WHITE)
    one, other = (edge[1] * (1 - t) + edge[2] * t - out * 0.002 for t in (0.25, 0.75))
    lamp.face([(p.x, y, p.z) for p, y in ((one, start - 0.03), (one, end + 0.03), (other, end + 0.03),
                                          (other, start - 0.03))], -out, "LIGHT_WHITE")
    house.made("CABIN_LAVATORY_LAMP_HOUSE", into)
    lamp.made("CABIN_LAVATORY_LIGHT", into)


def build(into):
    outside, inside = Parts(), Parts()
    shell(outside)
    outside.made("CABIN_LAVATORY", into)
    for piece in (toilet, basin, rear_wall):
        piece(inside)
    inside.made("CABIN_LAVATORY_INSIDE", into)
    light(into)
    door(into)
