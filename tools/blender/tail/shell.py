"""Collects the faces of one object from patches given in the flat view of a surface: (x behind the nose, along the span
or the height, sideways out of the middle plane). Fin and tailplane use the same patches, placed in another way."""
import bpy
import numpy as np

from blender import kit, paint

FIN_FROM, FIN_TO, DORSAL_FROM = 15.99, 21.30, 10.69  # the parts of the aircraft each livery zone shows


def fin_place(point):
    """Fin and rudder: sideways is to the right."""
    x, height, side = point
    return side, -x, height


def stab_place(half):
    """One half of the tailplane (1 right, -1 left): sideways is up."""
    def place(point):
        x, out, up = point
        return half * out, -x, up
    return place


def fin_paint(corners, side):
    """The livery's places for the corners of one face of the fin: each side as seen from outside. The whole face lies
    in the zone of its middle."""
    if sum(x for x, _, _ in corners) / len(corners) < FIN_FROM + 0.004:
        zone = "dorsal left" if side < 0 else "dorsal right"
        first, last, foot = DORSAL_FROM, FIN_FROM + 0.01, 0.6
    else:
        zone, first, last, foot = "fin left" if side < 0 else "fin right", FIN_FROM, FIN_TO, 0.575
    places = [(x - first if side < 0 else last - x, height - foot) for x, height, _ in corners]
    return [paint.flat(zone, min(5.3, max(0.0, across)), max(0.0, up)) for across, up in places]


def stab_paint(half):
    """The same for one half of the tailplane, seen from above or below with the nose up."""
    def places(corners, side):
        name = "tailplane %s %s" % ("right" if half > 0 else "left", "top" if side > 0 else "bottom")
        mirrored = (half > 0) != (side > 0)
        return [paint.flat(name, 3.45 - out if mirrored else out, min(1.75, max(0.0, 20.94 - x)))
                for x, out, _ in corners]
    return places


class Shell:
    """The points and faces of one object."""

    def __init__(self, place, painted, level=0.0):
        self.place, self.painted, self.level = place, painted, level
        self.points, self.known, self.faces, self.slots, self.uv, self.materials = [], {}, [], [], [], []

    def at(self, point):
        """A flat-view point in the aircraft's axes."""
        x, y, z = self.place(point)
        return np.array((x, y, z + self.level))

    def index(self, spot):
        key = tuple(np.round(spot, 5))
        if key not in self.known:
            self.known[key] = len(self.points)
            self.points.append(spot)
        return self.known[key]

    def face(self, corners, facing, material, side):
        """One face that looks towards `facing` (a flat-view direction). `side` picks the livery zone."""
        spots = [self.at(corner) for corner in corners]
        ids = [self.index(spot) for spot in spots]
        keep = [i for i in range(len(ids)) if ids[i] != ids[i - 1]]
        if len(set(ids)) < 3 or len(keep) < 3 or len({ids[i] for i in keep}) < len(keep):
            return
        ids, spots, corners = [ids[i] for i in keep], [spots[i] for i in keep], [corners[i] for i in keep]
        normal = np.cross(spots[1] - spots[0], spots[2] - spots[0])
        if len(ids) == 4:
            normal = np.cross(spots[2] - spots[0], spots[3] - spots[1])
        if np.linalg.norm(normal) < 1e-9:
            return
        if normal @ np.array(self.place(facing)) < 0:
            ids, spots, corners = ids[::-1], spots[::-1], corners[::-1]
        if material not in self.materials:
            self.materials.append(material)
        self.faces.append(ids)
        self.slots.append(self.materials.index(material))
        if material.startswith("PAINT_WINGS"):
            self.uv += self.painted(corners, side)
        else:
            axes = [k for k in range(3) if k != int(np.abs(normal).argmax())]
            self.uv += [(spot[axes[0]], spot[axes[1]]) for spot in spots]

    def patch(self, rows, facing, material="PAINT_WINGS", side=None):
        """A grid of faces. `facing` is a direction, or a function of a face's middle that gives one."""
        for one, other in zip(rows, rows[1:]):
            for j in range(len(one) - 1):
                corners = (one[j], one[j + 1], other[j + 1], other[j])
                middle = np.mean(corners, 0)
                towards = facing(middle) if callable(facing) else facing
                self.face(corners, towards, material, side or (1 if middle[2] > 0 else -1))

    def bridge(self, line, facing, material="PAINT_WINGS"):
        """Closes the body between a line on one side and its mirror image on the other."""
        self.patch([[(x, s, up), (x, s, -up)] for x, s, up in line], facing, material)

    def make(self, name, into, parent=None, origin=(0.0, 0.0, 0.0), sharp=32.0):
        """The object, with its origin at a place of the aircraft; a parent must have no rotation."""
        bpy.context.view_layer.update()
        base = np.array(parent.matrix_world.translation) if parent else np.zeros(3)
        points = [point - np.array(origin) for point in self.points]
        return kit.mesh(name, points, self.faces, self.materials, into, parent, np.array(origin) - base, self.slots,
                        self.uv, sharp)
