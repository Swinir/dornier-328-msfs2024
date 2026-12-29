"""Meshes as plain triangles in the sim's axes, and how they become the vertices of a glTF file.

Blender has x to the right, y forward and z up; the sim has +X left, +Y up, +Z forward. That is a turn, not a mirror
image, so faces keep looking the same way. A Shape holds three corners a triangle and shares nothing, so shapes can be
moved, joined and cut freely; primitives() welds the corners that agree in everything.
"""
import dataclasses

import numpy as np

from blender.export import looks, textures
from model.document import LIMIT

TURN = np.array([[-1.0, 0, 0, 0], [0, 0, 1.0, 0], [0, 1.0, 0, 0], [0, 0, 0, 1.0]])  # Blender's axes to the sim's
STEPS = {"position": 1e-5, "normal": 1e-3, "uv": 1e-5, "uv2": 1e-5, "colour": 1e-3}  # what counts as the same corner
CELL = 4  # the sim keeps texture coordinates as 16-bit floats: a repeating texture is moved to within two repeats of 0


def turned(matrix):
    """A placement given in Blender's axes, in the sim's axes."""
    return TURN @ np.asarray(matrix, float) @ TURN.T


@dataclasses.dataclass
class Shape:
    """Triangles: arrays with a row per corner, and a material's name per triangle."""
    position: np.ndarray
    normal: np.ndarray
    uv: np.ndarray
    uv2: np.ndarray      # the second texture coordinates, nan where there are none
    colour: np.ndarray   # nan where there is none
    material: np.ndarray

    def __len__(self):
        return len(self.material)

    def size(self):
        """The longest diagonal of its box."""
        return float(np.linalg.norm(np.ptp(self.position, axis=0))) if len(self) else 0.0

    def moved(self, matrix):
        """The same triangles seen from another node. A mirror image has its corners put the other way round."""
        block = np.asarray(matrix, float)
        normal = self.normal @ np.linalg.inv(block[:3, :3])
        normal /= np.maximum(np.linalg.norm(normal, axis=1, keepdims=True), 1e-12)
        made = dataclasses.replace(self, position=self.position @ block[:3, :3].T + block[:3, 3], normal=normal)
        return made if np.linalg.det(block[:3, :3]) > 0 else made.corners(np.arange(len(self))[:, None] * 3 + [0, 2, 1])

    def corners(self, picked):
        """The triangles whose corners have these numbers, three a row."""
        rows = np.asarray(picked).ravel()
        return Shape(self.position[rows], self.normal[rows], self.uv[rows], self.uv2[rows], self.colour[rows],
                     self.material[rows[::3] // 3])

    def only(self, mask):
        return self.corners(np.nonzero(mask)[0][:, None] * 3 + [0, 1, 2])

    def areas(self):
        a, b, c = (self.position[at::3] for at in range(3))
        return np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2


def joined(shapes):
    return Shape(*(np.concatenate([getattr(one, field.name) for one in shapes])
                   for field in dataclasses.fields(Shape)))


def read(thing, graph):
    """An object's mesh with its modifiers applied, in the object's own axes turned to the sim's."""
    seen = thing.evaluated_get(graph)
    data = seen.to_mesh()
    data.calc_loop_triangles()
    count = len(data.loop_triangles)
    loops, faces = np.empty(count * 3, np.int32), np.empty(count, np.int32)
    data.loop_triangles.foreach_get("loops", loops)
    data.loop_triangles.foreach_get("polygon_index", faces)

    def table(rows, name, width, kind=np.float32):
        found = np.empty(len(rows) * width, kind)
        rows.foreach_get(name, found)
        return found.reshape(-1, width) if width > 1 else found
    corners = table(data.loops, "vertex_index", 1, np.int32)[loops]
    slots = table(data.polygons, "material_index", 1, np.int32)[faces]
    names = np.array([slot.name if slot else "" for slot in seen.material_slots] or [""], dtype=object)
    empty = {width: np.full((count * 3, width), np.nan) for width in (2, 4)}
    layers = data.uv_layers
    colours = data.color_attributes.active_color
    if colours is not None:
        colour = table(colours.data, "color", 4)[loops if colours.domain == "CORNER" else corners]
    made = Shape(table(data.vertices, "co", 3)[corners] @ TURN[:3, :3].T,
                 table(data.corner_normals, "vector", 3)[loops] @ TURN[:3, :3].T,
                 table(layers["UV1"].data, "uv", 2)[loops] if "UV1" in layers else np.zeros((count * 3, 2)),
                 table(layers["UV2"].data, "uv", 2)[loops] if "UV2" in layers else empty[2],
                 empty[4] if colours is None else colour,
                 names[np.minimum(slots, len(names) - 1)])
    seen.to_mesh_clear()
    return standing(made.only(made.areas() > 1e-10))


def standing(shape):
    """The shape with the face's own direction for each corner that Blender could give none."""
    a, b, c = (shape.position[at::3] for at in range(3))
    facing = np.repeat(np.cross(b - a, c - a), 3, axis=0)
    lost = np.linalg.norm(shape.normal, axis=1) < 0.5
    shape.normal[lost] = facing[lost] / np.linalg.norm(facing[lost], axis=1, keepdims=True)
    return shape


def placed_uv(uv, material):
    """Texture coordinates as the file wants them: v downwards, metres turned into repeats and moved near 0."""
    material = looks.base(material)
    if not textures.pictures(material) and looks.kind(material) != "screen":  # the sim draws on a screen by itself
        return np.zeros((len(uv), 2))
    out = np.column_stack((uv[:, 0], uv[:, 1])).astype(float)
    tile = textures.tile(material)
    if tile:
        out /= tile
    out[:, 1] = -out[:, 1] if tile else 1.0 - out[:, 1]
    middle = out.reshape(-1, 3, 2).mean(axis=1)
    whole = np.repeat(np.floor(middle / CELL + 0.5) * CELL, 3, axis=0)
    if tile:
        out -= whole
    elif material == "DECAL_RIVETS":  # its rows repeat along u only
        out[:, 0] -= whole[:, 0]
    return out


def primitives(shape):
    """The shape as [(material, {attribute: packed bytes}, packed indices, how many vertices)], one or more for each
    material: a primitive holds LIMIT vertices at most."""
    found = []
    twice = ~np.isnan(shape.uv2[::3, 0]) & [looks.shaded(name) for name in shape.material]  # with baked shade
    for material, shade in sorted(set(zip(shape.material, twice.tolist()))):
        part = shape.only((shape.material == material) & (twice == shade))
        columns = {"position": part.position, "normal": part.normal, "uv": placed_uv(part.uv, material)}
        if shade:
            columns["uv2"] = np.column_stack((part.uv2[:, 0], 1.0 - part.uv2[:, 1]))
        if not np.isnan(part.colour).all():
            columns["colour"] = np.nan_to_num(part.colour, nan=1.0)
        table = np.column_stack(list(columns.values())) + 0.0
        steps = np.concatenate([np.full(rows.shape[1], STEPS[name]) for name, rows in columns.items()])
        keys = np.ascontiguousarray(np.round(table / steps).astype(np.int64))
        packed = keys.view(np.dtype((np.void, keys.dtype.itemsize * keys.shape[1]))).ravel()
        _, first, where = np.unique(packed, return_index=True, return_inverse=True)
        order = np.argsort(first)  # vertices in the order the triangles use them
        place = np.empty_like(order)
        place[order] = np.arange(len(order))
        rows, triangles = table[first[order]], place[where.ravel()].reshape(-1, 3)
        whole = (triangles[:, 0] != triangles[:, 1]) & (triangles[:, 1] != triangles[:, 2]) \
            & (triangles[:, 2] != triangles[:, 0])
        for vertices, corners in runs(triangles[whole]):
            found.append((material, attributes(rows[vertices], columns), corners.astype("<u2").tobytes(),
                          len(vertices)))
    return found


def attributes(rows, columns):
    """The vertices' numbers as {attribute: packed floats}."""
    names = {"position": "POSITION", "normal": "NORMAL", "uv": "TEXCOORD_0", "uv2": "TEXCOORD_1", "colour": "COLOR_0"}
    made, at = {}, 0
    for name, given in columns.items():
        part = rows[:, at:at + given.shape[1]]
        at += given.shape[1]
        if name == "normal":
            part = part / np.maximum(np.linalg.norm(part, axis=1, keepdims=True), 1e-12)
        made[names[name]] = (np.round(part, 6) + 0.0).astype("<f4").tobytes()
    return made


def runs(triangles, limit=LIMIT):
    """The triangles in groups that use at most `limit` vertices: (the vertices' numbers, the triangles renumbered)."""
    while len(triangles):
        newest = np.maximum.accumulate(triangles.max(axis=1))
        take = len(triangles)
        while True:
            used, corners = np.unique(triangles[:take], return_inverse=True)
            if len(used) <= limit:
                break
            take = min(take - 1, max(1, int(np.searchsorted(newest[:take], triangles[:take].min() + limit))))
        yield used, corners.reshape(-1, 3)
        triangles = triangles[take:]
