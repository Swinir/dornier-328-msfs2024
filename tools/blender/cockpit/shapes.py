"""Simple solids for the cockpit's room, gathered into one object at a time.

A Solid collects pieces (points, faces, a material for each piece) and becomes one Blender object at the end.
Every piece can be placed with a matrix, so a piece is described flat and at the origin.
"""
import math

import bmesh
import numpy as np
from mathutils import Matrix, Vector

from blender import kit
from blender.cockpit import smooth
from blender.cockpit.rings import inset, inside_out, tube_rings


ERROR = 0.00025     # metres: a pixel or less, seen from 30 cm
VISIBLE = 0.0028    # metres: a rounded edge of this size shows its facets to a pilot who leans towards it


def place(at=(0, 0, 0), x=0.0, y=0.0, z=0.0):
    """A matrix that turns about x, then y, then z (degrees) and moves to a place."""
    turn = Matrix.Rotation(math.radians(z), 4, "Z") @ Matrix.Rotation(math.radians(y), 4, "Y")
    return Matrix.Translation(at) @ turn @ Matrix.Rotation(math.radians(x), 4, "X")


def frame(at, out, up=(0, 0, 1)):
    """A matrix whose z axis points along `out` and whose y axis is as near `up` as it can be: for things that sit
    on a wall."""
    out = Vector(out).normalized()
    side = Vector(up).cross(out)
    if side.length < 1e-6:
        side = Vector((1, 0, 0))
    side.normalize()
    turn = Matrix((side, out.cross(side), out)).transposed()
    return Matrix.Translation(at) @ turn.to_4x4()


def round_steps(radius, steps):
    """How many corners a round part has: at least `steps`, and so many that none stands out more than ERROR.
    Fewer than eight are meant to be seen, as on a nut."""
    if steps < 8 or radius < 1e-6:
        return steps
    return max(steps, min(56, math.ceil(math.pi / math.acos(max(0.0, 1 - ERROR / radius)))))


class Solid:
    """Pieces that become one object."""

    def __init__(self):
        self.points, self.faces, self.names, self.slots, self.pairs = [], [], [], [], []
        self.facing = {}     # point -> the way out of the shape there, where it is known better than from the faces

    def add(self, points, faces, material, at=None, uv=None, slots=None, normals=None):
        """Adds a piece. `uv` has a pair per face corner, `slots` a material name per face instead of `material`,
        `normals` the way out at each point."""
        start = len(self.points)
        at = at or Matrix()
        if normals is not None:
            turn = at.to_3x3().inverted().transposed()
            ways = [(turn @ Vector(map(float, one))).normalized() for one in normals]
            self.facing.update(enumerate(ways, start))
        self.points += [at @ Vector(map(float, point)) for point in points]
        flip = (at.to_3x3().determinant() < 0) != inside_out(points, faces)
        corner = 0
        for i, face in enumerate(faces):
            pair = uv[corner:corner + len(face)] if uv is not None else [None] * len(face)
            corner += len(face)
            ring = [int(one) + start for one in face]
            self.faces.append(ring[::-1] if flip else ring)
            self.pairs += list(pair)[::-1] if flip else list(pair)
            name = slots[i] if slots else material
            if name not in self.names:
                self.names.append(name)
            self.slots.append(self.names.index(name))
        return self

    def box(self, size, material, at=None, bevel=0.003, steps=2):
        """A box with rounded edges round the origin. An edge that one can see from close by is never a single cut."""
        steps = max(steps, 2) if bevel >= VISIBLE else steps
        work = bmesh.new()
        bmesh.ops.create_cube(work, size=1.0, matrix=Matrix.Diagonal((*size, 1)))
        if bevel:
            bmesh.ops.bevel(work, geom=work.edges[:], offset=min(bevel, min(size) * 0.49), segments=steps, profile=0.5,
                            affect="EDGES", clamp_overlap=True)
        self._take(work, material, at)
        return self

    def mark(self, wide, high, material, at):
        """A single flat face, for a slot or a painted line."""
        return self.add([(x * wide / 2, y * high / 2, 0) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))],
                        [(0, 1, 2, 3)], material, at)

    def _take(self, work, material, at):
        work.verts.index_update()
        self.add([v.co.copy() for v in work.verts], [[v.index for v in f.verts] for f in work.faces], material, at)
        work.free()

    def lathe(self, profile, material, at=None, steps=20, slots=None, soft=False):
        """A turned part about z from (radius, height) pairs, going up its outside. Radius 0 closes an end.
        `soft` rounds it off over all its edges, which a small stamped part has and which costs the fewest points."""
        if not slots:
            steps = round_steps(max(r for r, _ in profile), steps)
        rings = [[(r * math.cos(a), r * math.sin(a), z) for a in np.arange(steps) * math.tau / steps]
                 for r, z in profile]
        ways = []
        for i, (radius, _) in enumerate(profile if soft else ()):
            (r, z), (s, w) = profile[max(i - 1, 0)], profile[min(i + 1, len(profile) - 1)]
            ways += [(0, 0, 1)] if radius < 1e-6 else [
                ((w - z) * math.cos(a), (w - z) * math.sin(a), r - s) for a in np.arange(steps) * math.tau / steps]
        return self.loft(rings, material, at, caps=(False, False), slots=slots, normals=ways or None)

    def loft(self, rings, material, at=None, caps=(True, True), closed=True, slots=None, uv=False, normals=None):
        """A skin over rings of the same number of points, given counter-clockwise round the way they go. A ring
        that has shrunk to a point closes the end. `slots` has a material per band, or per band and side."""
        points, starts, faces, names, pairs = [], [], [], [], []
        run = 0.0
        runs = []
        for i, ring in enumerate(rings):
            single = max((Vector(p) - Vector(ring[0])).length for p in ring) < 1e-6
            starts.append((len(points), single))
            points += [ring[0]] if single else list(ring)
            if i:
                run += (Vector(ring[0]) - Vector(rings[i - 1][0])).length
            runs.append(run)
        count = len(rings[0])
        round_ = [0.0]
        for a, b in zip(rings[len(rings) // 2], list(rings[len(rings) // 2][1:]) + [rings[len(rings) // 2][0]]):
            round_.append(round_[-1] + (Vector(b) - Vector(a)).length)
        for i in range(len(rings) - 1):
            (low, one), (high, other) = starts[i], starts[i + 1]
            for j in range(count if closed else count - 1):
                k = (j + 1) % count
                corners = [low if one else low + j, low if one else low + k, high if other else high + k,
                           high if other else high + j]
                pair = [(round_[j], runs[i]), (round_[j + 1], runs[i]), (round_[j + 1], runs[i + 1]),
                        (round_[j], runs[i + 1])]
                keep = [n for n in range(4) if corners[n] not in corners[:n]]
                if len(keep) < 3:
                    continue
                faces.append([corners[n] for n in keep])
                pairs += [pair[n] for n in keep]
                band = slots[i] if slots else material
                names.append(band if isinstance(band, str) else band[j])
        for end, wanted in ((0, caps[0]), (-1, caps[1])):
            start, single = starts[end]
            if wanted and not single:
                ring = list(range(start, start + count))
                faces.append(ring[::-1] if end == 0 else ring)
                pairs += [(points[n][0], points[n][1]) for n in faces[-1]]
                band = (slots[end] if slots else material)
                names.append(band if isinstance(band, str) else band[0])
        if normals:
            pairs, uv = [tuple(points[n][:2]) for face in faces for n in face], True
        return self.add(points, faces, material, at, pairs if uv else None, names, normals)

    def tube(self, path, radius, material, at=None, sides=10, caps=True, closed=False):
        """A round bar along a path. `radius` is a number or one per point, or (across, along the up) pairs."""
        one = radius[0] if isinstance(radius, (list, tuple)) else radius
        sides = round_steps(max(one) if isinstance(one, (list, tuple)) else one, sides)
        rings = tube_rings(path, radius, sides, closed)
        if closed:
            return self.loft(rings + [rings[0]], material, at, caps=(False, False), uv=True)
        return self.loft(rings, material, at, caps=(caps, caps), uv=True)

    def plate(self, outline, thick, material, at=None, bevel=0.0, steps=2, side=None, back=False):
        """A flat plate from an outline (counter-clockwise seen from +z) with its top at z = 0 and a rounded top
        edge. `side` is another material for the edge; `back` closes the underside where one can see it."""
        steps = max(steps, 2) if bevel >= VISIBLE else steps
        rings = [[(x, y, -thick) for x, y in outline]]
        names = [side or material]
        for step in range(steps + 1 if bevel else 1):
            turn = math.pi / 2 * step / steps if bevel else 0
            small = inset(outline, bevel * (1 - math.cos(turn)))
            rings.append([(x, y, -bevel * (1 - math.sin(turn))) for x, y in small])
            names.append(side or material)
        names[-1] = material
        return self.loft(rings, material, at, caps=(back, True), slots=names)

    def thing(self, name, into, parent=None, at=(0, 0, 0), sharp=35.0, detail=0, pivot=None):
        """The finished object; faces without texture coordinates of their own get them from their direction.
        The points are in the object's own axes, or in the aircraft's when a `pivot` (its origin) is given."""
        points = self.points
        if pivot is not None:
            points, at = [point - Vector(pivot) for point in points], pivot
        made = kit.mesh(name, points, self.faces, self.names, into, parent, at, slots=self.slots, sharp=sharp)
        layer = made.data.uv_layers["UV1"].data
        for i, pair in enumerate(self.pairs):
            if pair is not None:
                layer[i].uv = pair
        if self.facing:
            smooth.moulded(made, self.facing)
        if detail:
            made["detail"] = detail
        return made
