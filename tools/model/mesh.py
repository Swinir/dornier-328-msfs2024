"""A part's surface: vertices (position, normal, texture coordinate) and triangles, and how parts combine.

The axes are the ones the sim's models use: +Y up, the nose towards +Z, the left wing towards +X, metres.
A triangle's front is the side from which its corners run counter-clockwise.
"""
import math


def sub(a, b):
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def unit(vector):
    """The vector at length 1; straight up when it has no length."""
    length = math.sqrt(dot(vector, vector))
    return tuple(value / length for value in vector) if length > 1e-12 else (0.0, 1.0, 0.0)


class Mesh:
    """Per vertex a position, a normal and a texture coordinate; triangles as three vertex numbers."""

    def __init__(self, positions=(), normals=None, uvs=None, triangles=()):
        self.positions = [tuple(float(value) for value in point) for point in positions]
        self.normals = list(normals) if normals is not None else [(0.0, 1.0, 0.0)] * len(self.positions)
        self.uvs = list(uvs) if uvs is not None else [(0.0, 0.0)] * len(self.positions)
        self.triangles = [tuple(triangle) for triangle in triangles]

    def bounds(self):
        """The lowest and the highest corner of the box around every vertex."""
        return (tuple(min(point[axis] for point in self.positions) for axis in range(3)),
                tuple(max(point[axis] for point in self.positions) for axis in range(3)))


def join(*meshes):
    """One mesh holding every vertex and triangle of the given ones."""
    whole = Mesh()
    for part in meshes:
        first = len(whole.positions)
        whole.positions += part.positions
        whole.normals += part.normals
        whole.uvs += part.uvs
        whole.triangles += [(a + first, b + first, c + first) for a, b, c in part.triangles]
    return whole


def mirrored(part, flip_u=True):
    """The part on the other side of the aircraft: x changes sign and the triangles turn round.

    flip_u turns the texture as well (u becomes 1 - u), so that writing on it reads from that side too."""
    return Mesh([(0.0 - x, y, z) for x, y, z in part.positions], [(0.0 - x, y, z) for x, y, z in part.normals],
                [(1.0 - u if flip_u else u, v) for u, v in part.uvs], [(a, c, b) for a, b, c in part.triangles])


def both_sides(half, flip_u=True):
    """A left half and its mirror image as one mesh."""
    return join(half, mirrored(half, flip_u))


def moved(part, by):
    """The part shifted by a distance along each axis."""
    return Mesh([(x + by[0], y + by[1], z + by[2]) for x, y, z in part.positions], part.normals, part.uvs,
                part.triangles)


def mapped(part, uv):
    """The part with texture coordinates worked out from each position by the function uv."""
    return Mesh(part.positions, part.normals, [tuple(float(value) for value in uv(point)) for point in part.positions],
                part.triangles)


def smooth(part, half=False):
    """The part with smooth normals: the mean of the normals of the triangles around a place, each weighted by
    its angle there. Vertices at the same place share it, so a seam does not show.

    half says the part is the left half of a mirrored one: its normals on the middle plane stay in that plane,
    as they would with the other half beside it."""
    sums = {}
    places = [tuple(round(value, 6) for value in point) for point in part.positions]
    for triangle in part.triangles:
        corners = [part.positions[number] for number in triangle]
        face = unit(cross(sub(corners[1], corners[0]), sub(corners[2], corners[0])))
        for at, number in enumerate(triangle):
            one, other = unit(sub(corners[at - 2], corners[at])), unit(sub(corners[at - 1], corners[at]))
            angle = math.acos(max(-1.0, min(1.0, dot(one, other))))
            old = sums.get(places[number], (0.0, 0.0, 0.0))
            sums[places[number]] = tuple(old[axis] + face[axis] * angle for axis in range(3))
    normals = []
    for place in places:
        total = sums.get(place, (0.0, 0.0, 0.0))
        normals.append(unit((0.0, total[1], total[2]) if half and place[0] == 0 else total))
    return Mesh(part.positions, normals, part.uvs, part.triangles)
