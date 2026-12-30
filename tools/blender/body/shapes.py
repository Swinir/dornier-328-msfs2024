"""Small solid shapes for the things that sit on the body: boxes, plates, tubes and turned parts, gathered into one
object with a material for each piece."""
import math

import bmesh
from mathutils import Matrix, Vector

from blender import kit


def frame(ahead, up=(0, 0, 1)):
    """Three directions at right angles, as the columns of a matrix: sideways, along `ahead`, and near `up`."""
    ahead = Vector(ahead).normalized()
    side = ahead.cross(Vector(up))
    if side.length < 1e-6:
        side = ahead.cross(Vector((1, 0, 0)))
    side.normalize()
    return Matrix((side, ahead, side.cross(ahead))).transposed()


class Pieces:
    """Points and faces of several solids that become one object."""

    def __init__(self):
        self.points, self.faces, self.slots, self.materials = [], [], [], []

    def add(self, points, faces, material):
        """Adds a solid given by its own points and faces."""
        if material not in self.materials:
            self.materials.append(material)
        first = len(self.points)
        self.points += [Vector(point) for point in points]
        self.faces += [[first + i for i in face] for face in faces]
        self.slots += [self.materials.index(material)] * len(faces)

    def box(self, middle, size, material, axes=None):
        """A box round its middle; `axes` is a matrix with its three directions."""
        axes, middle = axes or Matrix.Identity(3), Vector(middle)
        signs = [(x, y, z) for z in (-1, 1) for y in (-1, 1) for x in (-1, 1)]
        points = [middle + axes @ Vector([sign * long / 2 for sign, long in zip(row, size)]) for row in signs]
        self.add(points, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)], material)

    def plate(self, outline, thick, material):
        """A flat closed outline in space made `thick` (a vector) deep."""
        points, thick = [Vector(point) for point in outline], Vector(thick)
        size = len(points)
        area = sum((points[i].cross(points[(i + 1) % size]) for i in range(size)), Vector())
        if area.dot(thick) > 0:
            points.reverse()
        faces = [list(range(size)), [2 * size - 1 - i for i in range(size)]]
        faces += [[(i + 1) % size, i, i + size, (i + 1) % size + size] for i in range(size)]
        self.add(points + [point + thick for point in points], faces, material)

    def tube(self, path, radius, material, sides=8, flat=1.0, up=None):
        """A round bar along a path with closed ends. `radius` may be a list; `flat` squeezes it along `up`."""
        path = [Vector(point) for point in path]
        if up is None:  # the axis the path runs along least, so that the rings do not twist
            up = min(((0, 0, 1), (0, 1, 0), (1, 0, 0)), key=lambda axis: max(
                abs((other - one).normalized().dot(Vector(axis))) for one, other in zip(path, path[1:])))
        wide = radius if isinstance(radius, (list, tuple)) else [radius] * len(path)
        points, faces = [], []
        for i, point in enumerate(path):
            axes = frame(path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)], up)
            points += [point + axes.col[0] * wide[i] * math.cos(math.tau * k / sides)
                       + axes.col[2] * wide[i] * flat * math.sin(math.tau * k / sides) for k in range(sides)]
        for i in range(len(path) - 1):
            faces += [(i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides,
                       (i + 1) * sides + k) for k in range(sides)]
        last = (len(path) - 1) * sides
        faces += [list(range(sides))[::-1], [last + k for k in range(sides)]]
        if (points[1] - points[0]).cross(points[2] - points[1]).dot(path[1] - path[0]) < 0:
            faces = [face[::-1] for face in faces]
        self.add(points, faces, material)

    def turned(self, profile, foot, along, material, sides=16, stretch=None):
        """A turned part: `profile` is (radius, distance along the axis) from the foot on; a radius of 0 closes it.
        `stretch` = (direction, factor) makes it oval."""
        axes, foot = frame(along, (0.31, 0.17, 0.93)), Vector(foot)
        points, rings = [], []
        for radius, far in profile:
            count = 1 if radius < 1e-6 else sides
            rings.append([len(points) + k for k in range(count)])
            for k in range(count):
                off = (axes.col[0] * math.cos(math.tau * k / sides) + axes.col[2] * math.sin(math.tau * k / sides))
                off = off * radius
                if stretch:
                    way = Vector(stretch[0]).normalized()
                    off += way * off.dot(way) * (stretch[1] - 1)
                points.append(foot + axes.col[1] * far + off)
        faces = []
        for one, other in zip(rings, rings[1:]):
            for k in range(sides):
                face = [one[k % len(one)], other[k % len(other)], other[(k + 1) % len(other)], one[(k + 1) % len(one)]]
                face = list(dict.fromkeys(face))
                if len(face) > 2:
                    faces.append(face)
        self.add(points, faces, material)

    def fin(self, foot, out, ahead, chords, height, sweep, thick, material):
        """A small streamlined blade: `chords` at its foot and its tip, the tip `sweep` metres further back."""
        out, ahead = Vector(out).normalized(), Vector(ahead)
        ahead = (ahead - out * ahead.dot(out)).normalized()
        side = ahead.cross(out)
        shape = [(0.5, 0.0), (0.40, 0.30), (0.15, 0.50), (-0.20, 0.36), (-0.5, 0.0), (-0.20, -0.36), (0.15, -0.50),
                 (0.40, -0.30)]
        rings = [[Vector(foot) + out * up + ahead * (along * chord - back) + side * (across * thick * share)
                  for along, across in shape]
                 for up, chord, back, share in ((-0.02, chords[0], 0.0, 1.0), (height * 0.94, chords[1], sweep, 0.75),
                                                (height, chords[1] * 0.86, sweep, 0.35))]
        size = len(shape)
        faces = [[i * size + k, i * size + (k + 1) % size, (i + 1) * size + (k + 1) % size, (i + 1) * size + k][::-1]
                 for i in range(2) for k in range(size)]
        faces.append([2 * size + k for k in range(size)][::-1])
        self.add([point for ring in rings for point in ring], faces, material)

    def made(self, name, into, parent=None, at=(0, 0, 0), bevel=0.0, detail=0, sharp=40.0, origin=None):
        """The object with its origin `at` a place in its parent's axes, which is `origin` in the axes of the points if
        that differs; `bevel` rounds the edges sharper than 40 degrees."""
        points = [point - Vector(at if origin is None else origin) for point in self.points]
        thing = kit.mesh(name, points, self.faces, self.materials, into, parent, at, slots=self.slots, sharp=sharp)
        work = bmesh.new()
        work.from_mesh(thing.data)
        if bevel:
            edges = [edge for edge in work.edges if edge.is_manifold and edge.calc_face_angle() > math.radians(40)]
            bmesh.ops.bevel(work, geom=edges, offset=bevel, segments=1, affect="EDGES", profile=0.6,
                            clamp_overlap=True)
        work.to_mesh(thing.data)
        work.free()
        thing.data.shade_smooth()
        thing.data.set_sharp_from_angle(angle=math.radians(sharp))
        kit.box_uv(thing)
        if detail:
            thing["detail"] = detail
        return thing
