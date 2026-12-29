"""The last level of detail of a part, for the far distance: a few smooth lumps in one material.

Thinning a detailed mesh to a hundred triangles leaves tatters. So the part's points are cut into a few groups where
that saves the most empty space, and each group becomes the convex shape round it.
"""
import dataclasses

import bmesh
import numpy as np

from blender.export import scene, shapes, textures

TRIANGLES = 100  # at most, and 150 vertices: the documentation's numbers for the farthest level
LUMPS = 5        # at most: 20 triangles each still round off a fuselage
WORTH = 0.04     # of the first lump's volume: a cut that saves less is not made
CUTS = (0.2, 0.35, 0.5, 0.65, 0.8)  # where along a group a cut is tried


def last(items, name):
    """The items of the last level. A propeller has three corners a blade, because the sim turns its node."""
    if any(scene.PROPELLER.match(one.name) for one in items):
        return [dataclasses.replace(one, shape=blade_card(one.shape) if "BLADE" in one.name else None, clip=None)
                for one in items]
    items = scene.farther(items)
    whole = shapes.joined([one.shape.moved(one.place) for one in items if one.shape is not None and len(one.shape)])
    names, areas = whole.material.astype(str), whole.areas()
    main = max(np.unique(names), key=lambda one: areas[names == one].sum())
    return [scene.Item(name + "_FAR", None, np.eye(4), lumps(whole, main))]


def blade_card(shape):
    """A blade as a triangle seen from both sides: its root's width and its tip."""
    far = np.linalg.norm(shape.position, axis=1)
    tip = shape.position[far.argmax()]
    wide = shape.position[far < 0.6 * far.max()]
    ahead = np.linalg.svd(wide - wide.mean(axis=0) - np.outer((wide - wide.mean(axis=0)) @ tip, tip) / (tip @ tip),
                          full_matrices=False)[2][0]
    root = [wide[(wide @ ahead).argmin()], wide[(wide @ ahead).argmax()]]
    corners = np.array(root + [tip] + root[::-1] + [tip])
    facing = np.cross(corners[1] - corners[0], corners[2] - corners[0])
    normal = np.repeat([facing, -facing], 3, axis=0) / np.linalg.norm(facing)
    middle = np.tile(shape.uv[far.argmin()], (6, 1))
    return shapes.Shape(corners, normal, middle, middle * np.nan, np.full((6, 4), np.nan), shape.material[:2])


def hull(points):
    """The convex shape round some points: (its corners, its triangles, its volume)."""
    work = bmesh.new()
    for point in points:
        work.verts.new(point)
    made = bmesh.ops.convex_hull(work, input=work.verts)
    spare = [one for one in made["geom_interior"] + made["geom_unused"] if isinstance(one, bmesh.types.BMVert)]
    bmesh.ops.delete(work, geom=list(set(spare)), context="VERTS")
    bmesh.ops.triangulate(work, faces=work.faces)
    bmesh.ops.recalc_face_normals(work, faces=work.faces)
    work.verts.index_update()
    found = (np.array([tuple(vertex.co) for vertex in work.verts]).reshape(-1, 3),
             np.array([[vertex.index for vertex in face.verts] for face in work.faces], int).reshape(-1, 3),
             work.calc_volume() if work.faces else 0.0)
    work.free()
    return found


def coarse(points, step):
    """One point for each cube of this size that holds any: enough to measure a volume."""
    return points[np.unique(np.round(points / step).astype(int), axis=0, return_index=True)[1]]


def cut(points, step):
    """The two halves of a group that hold the least together: (volume saved, one half, other half)."""
    whole, best = hull(coarse(points, step))[2], (0.0, None, None)
    for axis in range(3):
        low, high = points[:, axis].min(), points[:, axis].max()
        for share in CUTS:
            edge = low + share * (high - low)
            halves = points[points[:, axis] <= edge + step], points[points[:, axis] >= edge - step]
            if min(map(len, halves)) < 4:
                continue
            saved = whole - sum(hull(coarse(half, step))[2] for half in halves)
            if saved > best[0]:
                best = (saved, *halves)
    return best


def spread(count):
    """Directions evenly spread over a ball."""
    turn, up = np.arange(count) * np.pi * (3 - 5 ** 0.5), 1 - (2 * np.arange(count) + 1) / count
    wide = np.sqrt(1 - up ** 2)
    return np.column_stack((wide * np.cos(turn), up, wide * np.sin(turn)))


def farthest(points, toward):
    """The points that lie farthest in some directions. The group counts as if it were as wide as long and high: a
    slender fuselage would else keep only its two ends."""
    even = (points - points.mean(axis=0)) / np.maximum(np.ptp(points, axis=0), 1e-6)
    return np.unique(points[(even @ toward.T).argmax(axis=0)], axis=0)


def lumps(whole, material):
    """The lumps as one shape. Each corner takes the texture place of the surface nearest to it, so that the livery's
    colours stay about right."""
    corners = whole.position.reshape(-1, 3, 3)
    between = (corners + corners[:, [1, 2, 0]]).reshape(-1, 3) / 2
    points = np.concatenate([whole.position, corners.mean(axis=1), between])
    step = whole.size() / 80
    first, groups = hull(coarse(points, step))[2], [points]
    tried = [cut(points, step)]
    while len(groups) < LUMPS:
        at = max(range(len(groups)), key=lambda number: tried[number][0])
        if tried[at][0] < WORTH * first:
            break
        _, *halves = tried.pop(at)
        del groups[at]
        groups += halves
        tried += [cut(half, step) for half in halves]
    for count in range(60, 3, -1):  # directions a lump, whose farthest points are its corners: the most that fit
        made = [hull(farthest(group, spread(count))) for group in groups]
        if sum(len(faces) for _, faces, _ in made) <= TRIANGLES:
            break
    mine = whole.only(whole.material == material)
    return shapes.joined([lump(points, faces, mine, material) for points, faces, _ in made if len(faces)])


def lump(points, faces, surface, material):
    """One convex shape with smooth corners. A picture that repeats is seen as one colour from so far: all corners take
    the same place of it, or each triangle would be moved by its own whole repeats and share no corner."""
    facing = np.cross(points[faces[:, 1]] - points[faces[:, 0]], points[faces[:, 2]] - points[faces[:, 0]])
    normal = np.zeros_like(points)
    np.add.at(normal, faces.ravel(), np.repeat(facing, 3, axis=0))
    normal /= np.maximum(np.linalg.norm(normal, axis=1, keepdims=True), 1e-12)
    near = np.array([np.linalg.norm(surface.position - point, axis=1).argmin() for point in points])
    if textures.tile(material):
        near[:] = near[0]
    rows, count = faces.ravel(), len(faces)
    return shapes.Shape(points[rows], normal[rows], surface.uv[near][rows], np.full((count * 3, 2), np.nan),
                        np.full((count * 3, 4), np.nan), np.full(count, material, dtype=object))
