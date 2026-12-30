"""Normals and texture places that let the faces round a point share it, so that a panel needs few vertices.

An edge stays hard only where both faces beside it are wide. A thin one, a bevel or the rim of a plate, takes the
normal of the wide face it borders: the bevel then shades from the one face to the other like a rounded edge.
"""
import math

import numpy as np

THIN = 0.0025               # metres from the edge to the far side of a face; at the pilot's distance about 3 pixels
FACET = 0.0045              # the same for the sides of round things, whose faces meet at up to 50 degrees
SLANT = 0.7                 # how much of the height goes into both texture axes


def flat_uv(points, faces):
    """Texture places in metres for every face corner: the panel seen from the front, slanted so that upright walls
    get their share too. A point has one place for all its faces."""
    spots = np.asarray(points, np.float32)
    uv = spots[:, :2] + SLANT * spots[:, 2:]
    return uv[np.concatenate([np.asarray(face) for face in faces])]


def _root(owner, one):
    """The first member of the group that holds this one."""
    while owner[one] != one:
        owner[one] = owner[owner[one]]
        one = owner[one]
    return one


def _groups(count, pairs):
    """The group number of each member, when the members of every pair belong together."""
    owner = list(range(count))
    for one, other in pairs:
        owner[_root(owner, one)] = _root(owner, other)
    return [_root(owner, one) for one in range(count)]


def soft(data, sharp=35.0):
    """Gives a mesh its own normals: as few at each point as the eye allows."""
    faces = [tuple(face.vertices) for face in data.polygons]
    normals = np.array([face.normal for face in data.polygons])
    areas = [face.area for face in data.polygons]
    points = np.array([point.co for point in data.vertices])
    edges, corner = {}, 0
    corners = []                                            # (face, point) of every face corner
    for number, face in enumerate(faces):
        for i, point in enumerate(face):
            after = (i + 1) % len(face)
            edges.setdefault(tuple(sorted((point, face[after]))), []).append((number, corner + i, corner + after))
            corners.append((number, point))
        corner += len(face)
    near, joined = [], []                                   # corners that shade alike, and those that share a normal
    for ends, sides in edges.items():
        if len(sides) != 2:
            continue
        (one, a, b), (other, c, d) = sides
        if corners[a][1] != corners[c][1]:
            c, d = d, c
        angle = math.degrees(math.acos(max(-1.0, min(1.0, float(normals[one] @ normals[other])))))
        long = max(float(np.linalg.norm(points[ends[0]] - points[ends[1]])), 1e-9)
        depth = min(areas[one], areas[other]) / long
        if angle <= sharp:
            near += [(a, c), (b, d)]
        if angle <= sharp or depth < (FACET if angle <= 50 else THIN):
            joined += [(a, c), (b, d)]
    alike, shared = _groups(len(corners), near), _groups(len(corners), joined)
    parts = {}
    for i, (face, _) in enumerate(corners):
        part = parts.setdefault(shared[i], {}).setdefault(alike[i], [0.0, np.zeros(3)])
        part[0] += areas[face]
        part[1] = part[1] + normals[face] * areas[face]
    chosen = {}
    for key, part in parts.items():
        most = max(area for area, _ in part.values())
        out = sum(way for area, way in part.values() if area > most * 0.5)
        length = float(np.linalg.norm(out))
        chosen[key] = tuple(out / length) if length > most * 0.1 else None
    data.set_sharp_from_angle(angle=math.pi)
    data.normals_split_custom_set([chosen[shared[i]] or tuple(normals[face]) for i, (face, _) in enumerate(corners)])
