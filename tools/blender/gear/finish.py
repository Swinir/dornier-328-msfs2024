"""Makes a part light for the simulator, which counts corners, not faces: a corner counts again for every hard edge and
every jump of the texture. So bevelled edges are shaded smooth with the big faces deciding (weighted normals), only
real corners stay hard, faces buried in another solid of the same object go, and small solids get one texture view.
"""
import math

import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

SMALL = 0.360                # a solid shorter than this gets one view of the texture and
TINY = 0.060                 # one shorter than this no hard edges
SLANT = np.array([[1.0, 0.0], [0.0, 1.0], [0.55, 0.38]])     # that view is slanted, so that it has no blind side
WAY = Vector((0.5377, 0.3331, 0.7746))       # any direction that no part is aligned with


def groups(count, pairs):
    """The number of the group each of `count` things belongs to when these pairs belong together."""
    root = list(range(count))

    def top(i):
        while root[i] != i:
            root[i] = root[root[i]]
            i = root[i]
        return i
    for one, other in pairs:
        root[top(other)] = top(one)
    return np.array([top(i) for i in range(count)])


def solids(count, faces):
    """The number of the solid each point belongs to."""
    return groups(count, ((face[0], other) for face in faces for other in face[1:]))


def _closed(faces):
    pairs = [pair for face in faces for pair in zip(face, face[1:] + face[:1])]
    known = set(pairs)
    return len(known) == len(pairs) and all((b, a) in known for a, b in pairs)


class Closed:
    """The closed solids of a part, to ask whether a place lies inside one of them."""

    def __init__(self, points, faces):
        points, self.found = np.asarray(points), []
        number, mine = solids(len(points), faces), {}
        for face in faces:
            mine.setdefault(number[face[0]], []).append(tuple(face))
        for name, own in mine.items():
            if _closed(own):
                used, own = used_only(own)
                spots = points[used]
                tree = BVHTree.FromPolygons(spots.tolist(), own)
                self.found.append((name, spots.min(0), spots.max(0), tree))

    def holds(self, places, besides=None):
        """Whether one solid, not `besides`, holds all these places."""
        low, high = np.min(places, 0), np.max(places, 0)
        return any(name != besides and (low > least).all() and (high < most).all()
                   and all(_inside(tree, place) for place in places) for name, least, most, tree in self.found)


def _inside(tree, place):
    start, crossed = Vector(place), 0
    while True:
        hit = tree.ray_cast(start, WAY)
        if hit[0] is None:
            return crossed % 2 == 1
        crossed, start = crossed + 1, hit[0] + WAY * 1e-6


def visible(points, faces, around=None):
    """Numbers of the faces that are not buried in another solid of the part, nor in `around`, the part they sit on."""
    points = np.asarray(points)
    number, own = solids(len(points), faces), Closed(points, faces)
    kept = []
    for i, face in enumerate(faces):
        spots = points[list(face)]
        places = [*spots, spots.mean(0)]
        if not own.holds(places, number[face[0]]) and not (around and around.holds(places)):
            kept.append(i)
    return kept


def welded(points, faces, among):
    """Points out of `among` that fall together become one. Gives the numbers of the points kept and
    the faces with new numbers."""
    first, new, kept = {}, [], []
    for i, point in enumerate(points):
        key = tuple(np.round(point, 5)) if i in among else i
        if key not in first:
            first[key] = len(kept)
            kept.append(i)
        new.append(first[key])
    return kept, [tuple(new[i] for i in face) for face in faces]


def used_only(faces):
    """The numbers of the points the faces use, and the faces with new numbers."""
    used = sorted({i for face in faces for i in face})
    new = {old: fresh for fresh, old in enumerate(used)}
    return used, [tuple(new[i] for i in face) for face in faces]


def _sizes(data):
    """The points of a mesh, the solid each belongs to and the size of every solid."""
    points = np.array([vertex.co for vertex in data.vertices])
    number = solids(len(points), [tuple(face.vertices) for face in data.polygons])
    return points, number, {name: np.ptp(points[number == name], axis=0) for name in np.unique(number)}


def flat_texture(data):
    """Each small solid gets the texture from one side as a whole."""
    points, number, sizes = _sizes(data)
    views = {}
    for name, size in sizes.items():
        if size.max() < SMALL:
            views[name] = np.argsort(size)[::-1]
    layer = data.uv_layers["UV1"].data
    for corner in data.loops:
        view = views.get(number[corner.vertex_index])
        if view is not None:
            layer[corner.index].uv = points[corner.vertex_index][view] @ SLANT


def shade(data, limit):
    """Hard edges over `limit` degrees; elsewhere the faces round a point share a normal, weighted by their size."""
    data.set_sharp_from_angle(angle=math.radians(limit))
    _, number, sizes = _sizes(data)
    for edge in data.edges:
        if sizes[number[edge.vertices[0]]].max() < TINY:
            edge.use_edge_sharp = False
    hard = {tuple(sorted(edge.vertices)) for edge in data.edges if edge.use_edge_sharp}
    waiting, pairs, weights = {}, [], np.zeros((len(data.loops), 3))
    for face in data.polygons:
        ring = list(face.loop_indices)
        weights[ring] = np.array(face.normal) * face.area
        for one, other in zip(ring, ring[1:] + ring[:1]):
            ends = {data.loops[one].vertex_index: one, data.loops[other].vertex_index: other}
            key = tuple(sorted(ends))
            if key in waiting:
                pairs += [(corner, ends[point]) for point, corner in waiting.pop(key).items()]
            elif key not in hard:
                waiting[key] = ends
    owner, total = groups(len(weights), pairs), np.zeros_like(weights)
    np.add.at(total, owner, weights)
    long = np.linalg.norm(total, axis=1, keepdims=True)
    data.normals_split_custom_set((total / np.maximum(long, 1e-12))[owner].tolist())
