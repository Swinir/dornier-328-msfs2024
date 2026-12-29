"""Collects the points, faces, materials and texture places of one object, and makes the object with clean shading."""
import math

import numpy as np

from blender import kit, paint
from blender.nacelle import cowl

TOP_LINE = 2.2    # the livery sheet's height of the nacelle's top line: outboard of the left one below, right above
AHEAD = 0.1       # metres left free ahead of the propeller in the sheet


def livery(side, aft, way):
    """The livery sheet's place: `aft` behind the propeller, `way` metres round from the top line, right positive."""
    return paint.flat("nacelle %s" % ("left" if side < 0 else "right"), AHEAD + aft, TOP_LINE + way)


class Solid:
    """One object in the making. A texture place is None for box mapping, or one pair per corner."""

    def __init__(self):
        self.points, self.faces, self.slots, self.uv, self.normals = [], [], [], [], {}

    def add(self, points):
        """Adds points and says their numbers."""
        first = len(self.points)
        self.points += [tuple(map(float, point)) for point in points]
        return list(range(first, len(self.points)))

    def face(self, corners, slot, uv=None):
        kept = [i for i, corner in enumerate(corners) if corner not in corners[:i]]
        if len(kept) > 2:
            self.faces.append(tuple(corners[i] for i in kept))
            self.slots.append(slot)
            self.uv.append([uv[i] for i in kept] if uv else None)

    def band(self, one, other, slot, uv=None, closed=False):
        """Faces between two rows of points. `uv` gives (rows' places of one, of other)."""
        for i in range(len(one) - (0 if closed else 1)):
            j = (i + 1) % len(one)
            self.face((one[i], other[i], other[j], one[j]), slot,
                      uv and (uv[0][i], uv[1][i], uv[1][j], uv[0][j]))

    def loops(self, rows, slot, closed=True, scale=1.0):
        """A tube through rows of points, with texture places in metres along and around it."""
        numbers = [self.add(row) for row in rows]
        rows = [np.asarray(row, float) for row in rows]
        far = np.cumsum([0.0] + [np.linalg.norm(b - a, axis=1).mean() for a, b in zip(rows, rows[1:])])
        girth = np.cumsum([0.0] + [math.dist(a, b) for a, b in zip(rows[0], np.roll(rows[0], -1, 0))])
        for one, other, low, high in zip(numbers, numbers[1:], far, far[1:]):
            for i in range(len(one) - (0 if closed else 1)):
                j = (i + 1) % len(one)
                self.face((one[i], other[i], other[j], one[j]), slot,
                          [(girth[i], low), (girth[i], high), (girth[i + 1], high), (girth[i + 1], low)])
        return numbers

    def make(self, name, into, at, materials=None, sharp=35.0):
        """The object, without the points that no face uses. Box mapping fills the texture places that no one gave."""
        used = sorted({corner for face in self.faces for corner in face})
        number = {corner: i for i, corner in enumerate(used)}
        self.points = [self.points[corner] for corner in used]
        self.faces = [tuple(number[corner] for corner in face) for face in self.faces]
        places = []
        for face, uv in zip(self.faces, self.uv):
            places += uv or box(np.array([self.points[corner] for corner in face]))
        made = kit.mesh(name, self.points, self.faces, materials or cowl.MATERIALS, into, at=at, slots=self.slots,
                        uv=places, sharp=sharp)
        if self.normals:
            self.shade(made)
        return made

    def shade(self, made):
        """Gives the faces on the nacelle's surface the direction of the exact shape, so that the triangles round a hole
        do not show in reflections. `normals` holds, for a face's number, the direction at each corner."""
        data = made.data
        found = np.empty(len(data.loops) * 3, np.float32)
        data.corner_normals.foreach_get("vector", found)
        found = found.reshape(-1, 3)
        for number, normals in self.normals.items():
            face = data.polygons[number]
            found[face.loop_start:face.loop_start + face.loop_total] = normals
        data.normals_split_custom_set([tuple(map(float, normal)) for normal in found])


def box(points):
    """Texture places in metres along the axis that a face looks at most."""
    normal = np.zeros(3)
    for one, other in zip(points, np.roll(points, -1, 0)):
        normal += np.cross(one, other)
    keep = [i for i in range(3) if i != np.abs(normal).argmax()]
    return [tuple(point[keep]) for point in points]
