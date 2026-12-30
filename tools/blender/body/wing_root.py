"""Where the wing goes through the body: a fillet round its leading edge and along its underside, and a shoulder that
fills the room between body and wing beside the inner flap.

The fixed wing ends at 0.935 m from the middle beside the flap (tools/blender/wing). The shoulder's outer wall stands
2 mm outside that end, so the flap moves past it, and nothing is seen through behind the flap. The fillet in front
follows photos 005, 010, 015 and 042; the shoulder's run-out behind the wing is an estimate: no photo shows it from
close by."""
import math

from mathutils import Vector

from blender import kit, paint
from blender.body import grid, surface
from blender.wing import layout, shape

WALL = 0.937             # the shoulder's outer side; the flap starts at 0.940
FRONT, FULL = 8.70, 9.12  # it grows out of the body between these distances behind the nose
END = 10.95              # and has sunk into it again here
INNER = 0.50             # where its top lies well inside the body
WIDE = 0.085             # the fillet's width on each side of the joint, by eye from 015 and 042


def _livery(point, rear):
    return paint.body(point, surface.paint_line(-point.y), rear=rear)


def _sheet(name, rings, into, normals=None):
    """A painted sheet through rows of points, cut in colour where the livery sheet is cut."""
    points = [point for ring in rings for point in ring]
    wide, faces, uv, outs = len(rings[0]), [], [], []
    for i in range(len(rings) - 1):
        for k in range(wide - 1):
            face = [i * wide + k, i * wide + k + 1, (i + 1) * wide + k + 1, (i + 1) * wide + k]
            a, b, c, d = (points[n] for n in face)
            middle = (a + b + c + d) / 4
            out = sum((normals[n] for n in face), Vector()) if normals else surface.onto(middle)[1]
            if (c - a).cross(d - b).dot(out) < 0:
                face.reverse()
            faces.append(face)
            uv += [_livery(points[n], -middle.y > paint.HALF) for n in face]
            outs += [normals[n] for n in face] if normals else []
    made = kit.mesh(name, points, faces, "PAINT_BODY", into, uv=uv, sharp=50)
    if normals:
        made.data.normals_split_custom_set([tuple(out) for out in outs])
    return made


def _top(back):
    """The height of the wing's upper skin at its fixed end, and of the trailing edge behind it."""
    back = min(back, shape.trailing(WALL) - 0.001)
    return layout.on(0.935, back, True)[2] - 0.004


def _shoulder(side, into):
    """The shoulder: at every distance behind the nose a line over its top, round its edge and down into the body."""
    trailing = shape.trailing(WALL)
    rings = []
    for back in grid.steps([(FRONT, 0.06), (FULL, 0.11), (trailing, 0.075), (END, None)]):
        if back < FULL:
            share = (back - FRONT) / (FULL - FRONT)
        else:
            share = max(0.0, 1 - max(0.0, back - trailing) / (END - trailing))
        share = share * share * (3 - 2 * share)
        top, around = _top(back), surface.at_height(back, 0.68, side)[1]
        start = surface.sheet((side * INNER, -back, surface.place(back, 0.0).z))[1]
        over = [(INNER, top), (0.62, top), (0.74, top), (0.84, top), (0.90, top - 0.001), (0.922, top - 0.005),
                (WALL - 0.003, top - 0.014), (WALL, top - 0.030), (WALL, 0.99), (WALL, 0.94), (WALL, 0.88),
                (WALL - 0.010, 0.80), (WALL - 0.030, 0.70)]
        ring = []
        for i, (x, z) in enumerate(over):
            place = start + (around - start) * (i / (len(over) - 1)) ** 0.8
            low = surface.place(back, place) - surface.facing(back, place) * 0.010
            ring.append(low.lerp(Vector((side * x, -back, z)), share))
        rings.append(ring)
    return _sheet("BODY_WING_SHOULDER_" + ("L" if side < 0 else "R"), rings, into)


def _joint(share, upper):
    """How far out the wing's skin leaves the body at a share of its chord."""
    low, high = 0.30, 1.20
    for _ in range(40):
        half = (low + high) / 2
        point = Vector(shape.surface(half, share, upper))
        near, out = surface.onto(point)
        low, high = (half, high) if (point - near).dot(out) < 0 else (low, half)
    return low


def _fillet(side, into):
    """The fillet: from the wing's skin to the body's, rounded, along the line where the two meet."""
    line = [(share, True) for share in (0.045, 0.03, 0.018, 0.009, 0.003)]
    line += [(share, False) for share in (0.0, 0.004, 0.012, 0.025, 0.045, 0.075, 0.12, 0.18, 0.25, 0.33, 0.42, 0.51,
                                          0.60, 0.66)]
    rings, normals = [], []
    for i, (share, upper) in enumerate(line):
        out = _joint(share, upper)
        corner = Vector(shape.surface(out, share, upper))
        wing = Vector(shape.facing(out, max(share, 0.0005), upper))
        body = surface.facing(-corner.y, surface.sheet(corner)[1])
        wide = WIDE * min(1.0, 0.25 + i / 5, 0.10 + (len(line) - 1 - i) / 4)
        down = (wing - body * wing.dot(body)).normalized()
        foot, body_out = surface.onto(corner + down * wide)
        reach = (body - wing * body.dot(wing)).normalized().x * wide
        head = Vector(shape.surface(out + max(reach, wide * 0.4), share, upper))
        wing = Vector(shape.facing(out + reach, max(share, 0.0005), upper))
        head, foot = head + wing * 0.0035, foot - body_out * 0.004  # over the boot's edge, and into the body
        for step in range(9):
            t = step / 8
            point = head * (1 - t) ** 2 + corner * 2 * t * (1 - t) + foot * t * t
            angle = wing.angle(body_out)
            turned = (wing * math.sin((1 - t) * angle) + body_out * math.sin(t * angle)).normalized()
            rings.append(Vector((side * point.x, point.y, point.z)))
            normals.append(Vector((side * turned.x, turned.y, turned.z)))
    rows = [rings[i:i + 9] for i in range(0, len(rings), 9)]
    return _sheet("BODY_WING_FILLET_" + ("L" if side < 0 else "R"), rows, into, normals)


def build(into):
    return [make(side, into) for side in (-1, 1) for make in (_shoulder, _fillet)]
