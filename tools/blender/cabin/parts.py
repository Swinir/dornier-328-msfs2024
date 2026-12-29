"""Collects the pieces of an object: the solids of body/shapes.py, and walls, long mouldings and soft shapes.

Every solid may bring its own texture coordinates in metres; a soft shape gets one sheet wrapped round it, because the
box mapping of kit.py would cut it into pieces and cost vertices.
"""
import math

from mathutils import Matrix, Vector

from blender import kit
from blender.body.shapes import Pieces
from blender.cabin import section


STRETCH = 2.5  # of the fine grain along a moulding: over 9 m the texture coordinates would else run on too far


def _seen_along(points):
    """Texture coordinates of a flat face in metres, seen along the axis it looks at most."""
    normal = Vector()
    for one, other in zip(points, points[1:] + points[:1]):
        normal += one.cross(other)
    axis = max(range(3), key=lambda k: abs(normal[k]))
    first, second = ((1, 2), (0, 2), (0, 1))[axis]
    return [(point[first], point[second]) for point in points]


def soft(corners, radius, steps=3):
    """A flat outline with its corners rounded: every corner becomes `steps` + 1 points."""
    line, count = [], len(corners)
    for i, corner in enumerate(corners):
        here, ends = Vector(corner), []
        for other in (Vector(corners[i - 1]), Vector(corners[(i + 1) % count])):
            way = other - here
            ends.append(here + way.normalized() * min(radius, way.length * 0.49))
        for k in range(steps + 1):
            t = k / steps
            line.append(tuple(ends[0] * (1 - t) ** 2 + here * 2 * t * (1 - t) + ends[1] * t ** 2))
    return line


class Parts(Pieces):
    """Points and faces of several solids that become one object."""

    def __init__(self):
        super().__init__()
        self.uv = []

    def add(self, points, faces, material, uv=None):
        """Adds a solid; `uv` gives a list of pairs for each face."""
        super().add(points, faces, material)
        points = [Vector(point) for point in points]
        for number, face in enumerate(faces):
            self.uv += uv[number] if uv else _seen_along([points[i] for i in face])

    def face(self, points, towards, material):
        """One flat face that looks to the side of `towards`."""
        points = [Vector(point) for point in points]
        normal = Vector()
        for one, other in zip(points[1:], points[2:]):
            normal += (one - points[0]).cross(other - points[0])
        order = points if normal.dot(Vector(towards)) > 0 else points[::-1]
        self.add(order, [list(range(len(points)))], material)

    def band(self, one, other, towards, material):
        """Faces between two lines of as many points that share their corners. `towards` is the side they look to."""
        size, points = len(one), [Vector(point) for point in [*one, *other]]
        faces = []
        for i in range(size - 1):
            face = []
            for corner in (i, i + 1, size + i + 1, size + i):
                if all((points[corner] - points[have]).length > 1e-5 for have in face):
                    face.append(corner)
            if len(face) > 2:
                a, b, c = (points[corner] for corner in face[:3])
                faces.append(face if (b - a).cross(c - a).dot(Vector(towards)) > 0 else face[::-1])
        used = sorted({corner for face in faces for corner in face})
        faces = [[used.index(corner) for corner in face] for face in faces]
        self.add([points[corner] for corner in used], faces, material)

    def cap(self, outline, thick, material):
        """As plate, but without its first face: for what lies on a surface. It saves vertices."""
        points, thick = [Vector(point) for point in outline], Vector(thick)
        size = len(points)
        if sum((points[i - 1].cross(points[i]) for i in range(size)), Vector()).dot(thick) < 0:
            points.reverse()
        self.add(points + [point + thick for point in points], [list(range(size, 2 * size)),
                 *([i, (i + 1) % size, (i + 1) % size + size, i + size] for i in range(size))], material)

    def lid(self, middle, size, material, hidden, axes=None):
        """As box, but without the side towards `hidden`, one of its own axes such as (0, 0, 1)."""
        axes, axis = axes or Matrix.Identity(3), max(range(3), key=lambda k: abs(hidden[k]))
        one, other, foot = Vector(), Vector(), Vector(hidden) * size[axis] / 2
        first, second = (k for k in range(3) if k != axis)
        one[first], other[second] = size[first] / 2, size[second] / 2
        self.cap([Vector(middle) + axes @ (foot + one * a + other * b)
                  for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], axes @ (foot * -2), material)

    def wall(self, back, inner, low, high, side, ahead, material, steps=12):
        """A wall across the cabin on one side, from x = `inner` out to the lining, between two heights (no higher
        than the ceiling there). `ahead` is 1 when it looks to the nose, -1 when it looks to the tail."""
        first = section.angle_at(back, min(high, section.ceiling(back, inner)), 1)
        last = section.angle_at(back, low, 1)
        far = [section.at_angle(back, side * (first + (last - first) * i / steps), section.LINING - 0.008)[0]
               for i in range(steps + 1)]
        self.band([(inner, -back, point.z) for point in far], far, (0, ahead, 0), material)

    def moulding(self, profile, start, end, middle, material):
        """A profile of (x, height) drawn along the cabin, looking away from the point `middle`."""
        runs = [0.0]
        for one, other in zip(profile, profile[1:]):
            runs.append(runs[-1] + math.dist(one, other))
        size, faces, uv = len(profile), [], []
        for i in range(size - 1):
            face = [(0, i), (1, i), (1, i + 1), (0, i + 1)]
            (x0, z0), (x1, z1) = profile[i], profile[i + 1]
            out = Vector(((x0 + x1) / 2 - middle[0], 0, (z0 + z1) / 2 - middle[1]))
            if Vector((0, -1, 0)).cross(Vector((x1 - x0, 0, z1 - z0))).dot(out) < 0:
                face.reverse()
            faces.append([a * size + b for a, b in face])
            uv.append([((start, end)[a] / STRETCH, runs[b]) for a, b in face])
        self.add([(x, -back, z) for back in (start, end) for x, z in profile], faces, material, uv)

    def loft(self, rings, material, ends=(True, True)):
        """A closed soft shape through rings of as many points each, with one texture sheet round it."""
        size = len(rings[0])
        rings = [[Vector(point) for point in ring] for ring in rings]
        middle = [sum(ring, Vector()) / size for ring in rings]
        ups = [0.0]
        for one, other in zip(rings, rings[1:]):
            ups.append(ups[-1] + max((a - b).length for a, b in zip(one, other)))
        rounds = [0.0]
        for a, b in zip(rings[len(rings) // 2], rings[len(rings) // 2][1:] + rings[len(rings) // 2][:1]):
            rounds.append(rounds[-1] + (a - b).length)
        along = middle[-1] - middle[0]
        turn = sum(((a - middle[0]).cross(b - middle[0]).dot(along) for a, b in zip(rings[0], rings[0][1:])), 0.0)
        faces, uv = [], []
        for j in range(len(rings) - 1):
            for i in range(size):
                face = [(j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i)]
                if turn < 0:
                    face.reverse()
                faces.append([row * size + column % size for row, column in face])
                uv.append([(rounds[column], ups[row]) for row, column in face])
        for closed, row, backwards in zip(ends, (0, len(rings) - 1), (turn > 0, turn < 0)):
            if closed:
                order = list(range(size))[::-1 if backwards else 1]
                faces.append([row * size + i for i in order])
                uv.append([(rounds[i], ups[row]) for i in order])
        self.add([point for ring in rings for point in ring], faces, material, uv)

    def made(self, name, into, parent=None, at=(0, 0, 0), detail=0, sharp=40.0):
        """The object, its origin `at` a place in the axes of the points."""
        points = [point - Vector(at) for point in self.points]
        thing = kit.mesh(name, points, self.faces, self.materials, into, parent, at, slots=self.slots, uv=self.uv,
                         sharp=sharp)
        if detail:
            thing["detail"] = detail
        return thing
