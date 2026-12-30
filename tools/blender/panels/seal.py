"""A rubber seal along the line where two things of the finished scene run into each other. Without one such a joint is
a raw cut, whose steps are those of both meshes. Used where the glareshield ends in the side lining."""
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import intersect_ray_tri

NEAR = 0.0020       # metres: ends of two pieces so near to each other belong together
STEP = 0.004        # metres from point to point of the seal
SHORT = 0.030       # metres: shorter bits of a joint get no seal


def triangles(thing, paint=None):
    """The triangles of an object, as places of the aircraft: all, or those of one paint."""
    data, way = thing.data, thing.matrix_world
    data.calc_loop_triangles()
    points = [way @ point.co for point in data.vertices]
    names = [slot.name for slot in thing.material_slots]
    return points, [tuple(one.vertices) for one in data.loop_triangles
                    if paint is None or names[one.material_index] == paint]


def crossings(one, other):
    """Where the edges of one triangle go through another."""
    found = []
    for a, b in ((0, 1), (1, 2), (2, 0)):
        way = one[b] - one[a]
        here = intersect_ray_tri(*other, way, one[a], True) if way.length > 1e-9 else None
        if here and (here - one[a]).dot(way) <= way.length_squared:
            found.append(here)
    return found


def pieces(first, second, paint=None):
    """The short straight pieces in which two objects cut each other."""
    (p, f), (q, g) = triangles(first, paint), triangles(second)
    for i, j in BVHTree.FromPolygons(p, f).overlap(BVHTree.FromPolygons(q, g)):
        one, other = [p[n] for n in f[i]], [q[n] for n in g[j]]
        ends = crossings(one, other) + crossings(other, one)
        if len(ends) >= 2:
            pair = max(((a, b) for a in ends for b in ends), key=lambda two: (two[0] - two[1]).length)
            if (pair[0] - pair[1]).length > 1e-6:
                yield pair


def lines(left):
    """The pieces put together end to end, the nearest first, as lists of places."""
    left = list(left)
    while left:
        line = list(left.pop())
        while left:
            far, i, one, end = min((((piece[one] - line[end]).length, i, one, end) for i, piece in enumerate(left)
                                    for one in (0, 1) for end in (0, -1)))
            if far > NEAR:
                break
            line.insert(0 if end == 0 else len(line), left.pop(i)[1 - one])
        yield line


def eased(line, rounds=5):
    """The line with points at even distances and without the steps of the meshes."""
    line = np.array([tuple(point) for point in line])
    way = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
    if way[-1] < SHORT:
        return []
    spots = np.linspace(0, way[-1], round(way[-1] / STEP) + 1)
    line = np.stack([np.interp(spots, way, line[:, i]) for i in range(3)], 1)
    for _ in range(rounds):
        line[1:-1] = (line[:-2] + 2 * line[1:-1] + line[2:]) / 4
    return [Vector(point) for point in line]


def joints(thing, others, paint=None):
    """The lines for the seals between a thing, or its parts in this `paint` only, and those that it runs into."""
    found = [piece for other in others for piece in pieces(thing, other, paint)]
    return [line for line in map(eased, lines(found)) if line]
