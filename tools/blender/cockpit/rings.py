"""Geometry of lists of points that shapes.py builds its solids from."""
import math
from collections import Counter

import numpy as np
from mathutils import Vector


def inside_out(points, faces):
    """Whether a closed piece shows its inner side: each edge is then shared by two faces and the volume is negative.
    Open sheets have no inside; whoever makes them turns them."""
    points = [Vector(map(float, point)) for point in points]
    keys = [tuple(round(value, 6) for value in point) for point in points]
    edges = Counter(frozenset((keys[a], keys[b])) for face in faces for a, b in zip(face, [*face[1:], face[0]])
                    if keys[a] != keys[b])
    if any(number % 2 for number in edges.values()):
        return False
    return sum(points[face[0]].dot(points[a].cross(points[b]))
               for face in faces for a, b in zip(face[1:], face[2:])) < 0


def tube_rings(path, radius, sides=10, closed=False):
    """Rings round a path whose frame turns as little as it can from one point to the next."""
    path = [Vector(point) for point in path]
    count, rings = len(path), []
    side = None
    for i, point in enumerate(path):
        before = path[i - 1] if i or closed else point
        after = path[(i + 1) % count] if i < count - 1 or closed else point
        ahead = (after - before).normalized()
        if side is None:
            side = ahead.cross(Vector((0, 0, 1)))
            if side.length < 0.1:
                side = ahead.cross(Vector((0, 1, 0)))
        side = (side - ahead * side.dot(ahead)).normalized()
        up = side.cross(ahead)
        size = radius[i] if isinstance(radius, (list, tuple)) and not isinstance(radius[0], float) else radius
        if isinstance(radius, (list, tuple)) and isinstance(radius[0], float):
            size = radius[i] if len(radius) == count else radius
        wide, high = size if isinstance(size, (list, tuple)) else (size, size)
        rings.append([point + side * wide * math.cos(a) - up * high * math.sin(a)
                      for a in -np.arange(sides) * math.tau / sides])
    return rings


def inset(outline, by):
    """An outline moved inwards by a distance; corners stay sharp. Counter-clockwise."""
    if not by:
        return list(outline)
    found = []
    for i, here in enumerate(outline):
        before, after = Vector(outline[i - 1]), Vector(outline[(i + 1) % len(outline)])
        here = Vector(here[:2])
        one, other = (here - before.to_2d()).normalized(), (after.to_2d() - here).normalized()
        left, right = Vector((-one.y, one.x)), Vector((-other.y, other.x))
        middle = left + right
        middle /= max(middle.length_squared / 2, 0.3)
        found.append(tuple(here + middle * by))
    return found
