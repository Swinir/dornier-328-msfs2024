"""Collects the faces of one object, welds them and gives them their texture places. Faces are described for the
right wing; a sheet whose `side` is -1 mirrors them to the left."""
import bmesh
import bpy
import numpy as np

from blender import kit, paint


def wing_uv(point, zone):
    """The place on the wings' livery sheet: seen straight from above, across from the middle plane outwards."""
    x, y, _ = point
    name = "wing %s %s" % ("left" if x < 0 else "right", zone)
    return paint.flat(name, abs(x) + 0.15, min(2.5, 10.03 + y))  # only the nose inside the body reaches further


class Sheet:
    """Points are welded by their place, so that parts of a skin made one after another become one surface."""

    def __init__(self, side=1):
        self.side, self.points, self.known, self.faces, self.kinds = side, [], {}, [], []

    def add(self, corners, material, zone="top"):
        """A face from its corners; `zone` is the wing sheet's top or bottom. The way round does not matter."""
        numbers = []
        for x, y, z in corners:
            place = (x * self.side, y, z)
            key = tuple(round(value * 20000) for value in place)
            if key not in self.known:
                self.known[key] = len(self.points)
                self.points.append(place)
            if self.known[key] not in numbers:
                numbers.append(self.known[key])
        if len(numbers) > 2:
            self.faces.append(numbers)
            self.kinds.append((material, zone))

    def strip(self, one, other, material, zone="top"):
        """The faces between two lines of the same number of points."""
        for a, b, c, d in zip(one, one[1:], other[1:], other):
            self.add((a, b, c, d), material, zone)

    def loft(self, lines, material, zone="top"):
        for one, other in zip(lines, lines[1:]):
            self.strip(one, other, material, zone)

    def _outwards(self):
        """The faces' corners, all the way round seen from outside."""
        work = bmesh.new()
        spots = [work.verts.new(point) for point in self.points]
        made = [work.faces.new([spots[i] for i in face]) for face in self.faces]
        work.verts.index_update()
        bmesh.ops.recalc_face_normals(work, faces=made)
        faces = [[corner.index for corner in face.verts] for face in made]
        normals = [face.normal.copy() for face in made]
        work.free()
        return faces, normals

    def make(self, name, into, parent=None, origin=(0, 0, 0), sharp=35.0, tile_uv=None):
        """The object, with its origin at a place given in the aircraft's axes (or the parent's, if there is one)."""
        faces, normals = self._outwards()
        materials = sorted({kind[0] for kind in self.kinds})
        if parent:
            bpy.context.view_layer.update()  # a parent just made has no place in the world until then
        base = np.array(origin) + (np.array(parent.matrix_world.translation) if parent else 0)
        points, uv = np.array(self.points) - base, []
        for face, normal, (material, zone) in zip(faces, normals, self.kinds):
            if material == "PAINT_WINGS":
                middle = sum(self.points[i][0] for i in face)
                uv += [wing_uv(self._beside(i, middle), zone) for i in face]
            else:
                axis = max(range(3), key=lambda i: abs(normal[i]))
                pair = ((1, 2), (0, 2), (0, 1))[axis]
                uv += [tuple(points[i][list(pair)]) for i in face]
        slots = [materials.index(kind[0]) for kind in self.kinds]
        return kit.mesh(name, points, faces, materials, into, parent, origin, slots, uv, sharp)

    def _beside(self, number, middle):
        """A point for its texture place: on the middle plane it belongs to the face's side."""
        x, y, z = self.points[number]
        return (x if abs(x) > 1e-6 else (1e-9 if middle > 0 else -1e-9)), y, z
