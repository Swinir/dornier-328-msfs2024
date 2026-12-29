"""Small solid shapes from which every switch and plate is put together.

A Solid is points, faces and a material per face, in metres: x to the right, y to the top of the letters, z out of the
panel. Solids add up with +.
"""
import math

from mathutils import Matrix, Vector

PAINT = 0.0005              # below this height a shape is a painted mark without side walls


class Solid:
    """Points, faces and the material name of each face."""

    def __init__(self, points=(), faces=(), paints=()):
        self.points, self.faces, self.paints = list(points), list(faces), list(paints)

    def __add__(self, other):
        first = len(self.points)
        moved = [tuple(index + first for index in face) for face in other.faces]
        return Solid(self.points + other.points, self.faces + moved, self.paints + other.paints)

    def moved(self, x=0.0, y=0.0, z=0.0):
        return Solid([(a + x, b + y, c + z) for a, b, c in self.points], self.faces, self.paints)

    def turned(self, axis, degrees):
        """Turned round an axis ("X", "Y" or "Z") through the origin."""
        turn = Matrix.Rotation(math.radians(degrees), 3, axis)
        return Solid([tuple(turn @ Vector(point)) for point in self.points], self.faces, self.paints)


def total(solids):
    """All the solids in one."""
    whole = Solid()
    for one in solids:
        whole = whole + one
    return whole


def rect(width, height, radius=0.0, steps=2):
    """The outline of a rectangle round the origin, its corners rounded, anticlockwise from the lower right."""
    if radius <= 0:
        return [(width / 2, -height / 2), (width / 2, height / 2), (-width / 2, height / 2), (-width / 2, -height / 2)]
    line = []
    for corner, (sx, sy) in enumerate(((1, -1), (1, 1), (-1, 1), (-1, -1))):
        for step in range(steps + 1):
            angle = math.pi / 2 * (corner - 1 + step / steps)
            line.append((sx * (width / 2 - radius) + radius * math.cos(angle),
                         sy * (height / 2 - radius) + radius * math.sin(angle)))
    return line


def octagon(width, height, cut):
    """A rectangle with its corners cut off, as on most instruments."""
    return rect(width, height, cut, 1)


def circle(radius, sides=20):
    """A round outline."""
    return [(radius * math.cos(2 * math.pi * i / sides), radius * math.sin(2 * math.pi * i / sides))
            for i in range(sides)]


def shrunk(outline, by):
    """An outline moved inwards by a distance."""
    line = []
    for before, here, after in zip(outline[-1:] + outline[:-1], outline, outline[1:] + outline[:1]):
        one = Vector((here[0] - before[0], here[1] - before[1])).normalized()
        other = Vector((after[0] - here[0], after[1] - here[1])).normalized()
        inward = Vector((-one.y - other.y, one.x + other.x))
        inward = inward * (2 * by / max(inward.length_squared, 1e-9))
        line.append((here[0] + inward.x, here[1] + inward.y))
    return line


def loft(rings, paint, cap=True, floor=False):
    """A skin through rings of the same number of points, each ring a list of (x, y, z). `paint` is one name or one
    for each step between rings, and one more for the cap."""
    count, solid = len(rings[0]), Solid()
    paints = [paint] * len(rings) if isinstance(paint, str) else list(paint)
    for ring in rings:
        solid.points += ring
    for step in range(len(rings) - 1):
        for i in range(count):
            a, b = step * count + i, step * count + (i + 1) % count
            solid.faces.append((a, b, b + count, a + count))
            solid.paints.append(paints[step])
    if cap:
        solid.faces.append(tuple(range((len(rings) - 1) * count, len(rings) * count)))
        solid.paints.append(paints[-1])
    if floor:
        solid.faces.append(tuple(reversed(range(count))))
        solid.paints.append(paints[0])
    return solid


def extruded(line, colours, half):
    """A profile of (y, z) points drawn out from x = -half to half: an open sheet with a paint for each piece, seen
    from above."""
    size, solid = len(line), Solid([(side, y, z) for side in (-half, half) for y, z in line])
    for i in range(size - 1):
        solid.faces.append((i, i + size, i + 1 + size, i + 1) if line[-1][0] > line[0][0]
                           else (i + 1, i + 1 + size, i + size, i))
        solid.paints.append(colours[i])
    return solid


def level(outline, z):
    """An outline as a ring of points at one height."""
    return [(x, y, z) for x, y in outline]


def prism(outline, low, high, paint, bevel=0.0, floor=False):
    """An upright block over an outline, its upper edge cut by a bevel. A thinner one than PAINT is one flat face."""
    if high - low < PAINT and not floor:
        return flat(outline, high, paint)
    rings = [level(outline, low), level(outline, high - bevel)]
    if bevel:
        rings.append(level(shrunk(outline, bevel), high))
    return loft(rings, paint, floor=floor)


def block(width, height, low, high, paint, bevel=0.0, radius=0.0, floor=False):
    """An upright block, its middle at the origin; `radius` rounds its corners."""
    return prism(rect(width, height, radius), low, high, paint, bevel, floor)


def ring(outer, inner, low, high, paint, bevel=0.0, inside=None):
    """A frame between two outlines of the same number of points, open below; flat when it is thinner than PAINT."""
    if high - low < PAINT:
        return loft([level(outer, high), level(inner, high)], paint, cap=False)
    rings = [level(outer, low), level(outer, high - bevel)]
    if bevel:
        rings.append(level(shrunk(outer, bevel), high))
    rings += [level(inner, high), level(inner, low)]
    paints = [paint] * (len(rings) - 2) + [inside or paint]
    return loft(rings, paints, cap=False)


def flat(outline, z, paint):
    """One face looking out of the panel."""
    return Solid(level(outline, z), [tuple(range(len(outline)))], [paint])


def lathe(profile, paint, sides=20, cap=True, floor=False):
    """A round body: `profile` is (radius, height) from the bottom to the top."""
    return loft([level(circle(radius, sides), height) for radius, height in profile], paint, cap, floor)


def fluted(profile, paint, flutes=12, depth=0.0006, floor=False):
    """A round body with grooves for the fingers, as on dimmer knobs."""
    rings = []
    for radius, height in profile:
        rings.append([((radius - depth * (i % 2)) * math.cos(math.pi * i / flutes),
                       (radius - depth * (i % 2)) * math.sin(math.pi * i / flutes), height) for i in range(2 * flutes)])
    return loft(rings, paint, floor=floor)


def tube(path, radius, paint, sides=6):
    """A round bar along a path of points; `radius` is one number or one for each point."""
    points = [Vector(point) for point in path]
    radii = [radius] * len(points) if isinstance(radius, (int, float)) else radius
    rings, side = [], None
    for i, point in enumerate(points):
        ahead = (points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]).normalized()
        start = side or (Vector((0, 0, 1)) if abs(ahead.z) < 0.9 else Vector((1, 0, 0)))
        side = (start - ahead * start.dot(ahead)).normalized()
        other = ahead.cross(side)
        rings.append([tuple(point + (side * x + other * y)) for x, y in circle(radii[i], sides)])
    return loft(rings, paint, floor=True)


def bar(start, end, width, z, paint, thick=0.0003):
    """A painted line from one place on the panel to another, a hair above it."""
    one, other = Vector(start), Vector(end)
    along = other - one
    solid = block(along.length, width, 0.0, thick, paint)
    middle = (one + other) / 2
    return solid.turned("Z", math.degrees(math.atan2(along.y, along.x))).moved(middle.x, middle.y, z)
