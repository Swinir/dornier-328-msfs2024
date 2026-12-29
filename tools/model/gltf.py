"""Writes a model as glTF 2.0 in the form the sim's own models have: a .gltf (JSON) and one .bin.

As measured in the SDK's sample aircraft: float positions, normals and texture coordinates, 16-bit indices,
no tangents and no samplers; `ASOBO_normal_map_convention` on the asset and `ASOBO_unique_id` on every node;
a standard material has no extension. Axes: +Y up, the nose towards +Z, the left wing towards +X, metres.
The same model always gives the same bytes: positions, normals, texture coordinates and turns are rounded to
six decimals, because the last bits of a calculation differ between machines. Nothing here can say that the
sim accepts a file.
"""
import json
import math
import struct

from .mesh import unit

GENERATOR = "Swinir/MSFS-Plane tools/model/gltf.py"
LIMIT = 65535  # the most vertices of one primitive: indices are 16 bits and the number 65,535 is not allowed
STRIDES = {"indices": None, "vec3": 12, "vec2": 8, "times": None, "turns": None}  # kind of data -> byteStride
EXTENSIONS = ["ASOBO_normal_map_convention", "ASOBO_unique_id"]


def rounded(values):
    """Numbers at six decimals, and never minus zero."""
    return [round(float(value), 6) + 0.0 for value in values]


class Node:
    """A named place in the model. It may hold a mesh, be moved and turned, and carry other nodes."""

    def __init__(self, name, mesh=None, children=(), translation=None, rotation=None):
        self.name, self.mesh, self.children = name, mesh, list(children)
        self.translation, self.rotation = translation, rotation


class Material:
    """A standard material: a colour texture and, if given, the texture of occlusion (red), roughness (green)
    and metal (blue). Textures are named by the path from the model's folder to the picture."""

    def __init__(self, name, colour, comp=None, metallic=0.0, roughness=1.0):
        self.name, self.colour, self.comp, self.metallic, self.roughness = name, colour, comp, metallic, roughness


class Animation:
    """Turns one node, named by its name: times in seconds and a rotation (x, y, z, w) at each.

    The sim plays it by percentage: the first key is 0 %, the last 100 %."""

    def __init__(self, name, node, times, rotations):
        self.name, self.node, self.times, self.rotations = name, node, list(times), list(rotations)


def turn(axis, degrees):
    """A turn by an angle about an axis, counter-clockwise seen from the axis's tip, as (x, y, z, w)."""
    half = math.radians(degrees) / 2
    return tuple(value * math.sin(half) for value in unit(axis)) + (math.cos(half),)


class Bin:
    """The .bin being filled. Each kind of data is one stretch of bytes, named by one bufferView."""

    def __init__(self):
        self.data, self.accessors = {}, []

    def add(self, kind, code, rows, bounds=False):
        """Appends rows of numbers (code f: 32-bit float, H: 16-bit index); returns their accessor's number."""
        data = self.data.setdefault(kind, bytearray())
        width, shape = len(rows[0]), "<%d%s" % (len(rows[0]) * len(rows), code)
        numbers = [value for row in rows for value in row]
        packed = struct.pack(shape, *(numbers if kind in ("indices", "times") else rounded(numbers)))
        accessor = {"bufferView": list(self.data).index(kind)}
        if data:
            accessor["byteOffset"] = len(data)
        accessor.update(componentType=5126 if code == "f" else 5123, count=len(rows))
        if bounds:  # of the numbers as stored, which are rounded to 32 bits
            stored = struct.unpack(shape, packed)
            accessor["max"] = [max(stored[at::width]) for at in range(width)]
            accessor["min"] = [min(stored[at::width]) for at in range(width)]
        accessor["type"] = ("SCALAR", "VEC2", "VEC3", "VEC4")[width - 1]
        data += packed
        self.accessors.append(accessor)
        return len(self.accessors) - 1

    def views(self):
        """The bufferViews, each starting on a multiple of four bytes, and the whole .bin."""
        whole, views = bytearray(), []
        for kind, data in self.data.items():
            view = {"buffer": 0}
            if whole:
                view["byteOffset"] = len(whole)
            view["byteLength"] = len(data)
            if STRIDES[kind]:
                view["byteStride"] = STRIDES[kind]
            views.append(view)
            whole += data + bytes(-len(data) % 4)
        return views, bytes(whole)


def split(part, limit=LIMIT):
    """The part in runs of at most `limit` vertices: (the vertices' numbers, the triangles renumbered)."""
    if len(part.positions) <= limit:
        return [(range(len(part.positions)), part.triangles)]
    runs, used, triangles = [], {}, []
    for triangle in part.triangles:
        if len(used) + len([number for number in dict.fromkeys(triangle) if number not in used]) > limit:
            runs.append((list(used), triangles))
            used, triangles = {}, []
        for number in triangle:
            used.setdefault(number, len(used))
        triangles.append(tuple(used[number] for number in triangle))
    return runs + [(list(used), triangles)]


def primitive(store, part, run):
    vertices, triangles = run
    indices = store.add("indices", "H", [(number,) for triangle in triangles for number in triangle])
    names = {"POSITION": store.add("vec3", "f", [part.positions[number] for number in vertices], bounds=True),
             "NORMAL": store.add("vec3", "f", [part.normals[number] for number in vertices]),
             "TEXCOORD_0": store.add("vec2", "f", [part.uvs[number] for number in vertices])}
    return {"attributes": names, "indices": indices, "mode": 4, "material": 0}


def look(material):
    """The material, its textures and its images as the document lists them."""
    pictures = [material.colour] + ([material.comp] if material.comp else [])
    surface = {"baseColorTexture": {"index": 0}}
    entry = {"pbrMetallicRoughness": surface}
    if material.comp:
        surface["metallicRoughnessTexture"] = entry["occlusionTexture"] = {"index": 1}
    else:
        surface.update(metallicFactor=float(material.metallic), roughnessFactor=float(material.roughness))
    entry["name"] = material.name
    textures = [{"source": at, "name": path.rsplit("/", 1)[-1].rsplit(".", 1)[0]} for at, path in enumerate(pictures)]
    return {"materials": [entry], "textures": textures, "images": [{"uri": path} for path in pictures]}


def build(root, material, animations=(), bin_name="model.bin", limit=LIMIT):
    """The model as (the .gltf document, the bytes of the .bin). root is the one node of the scene."""
    nodes, store, meshes, listed = [], Bin(), [], []
    pending = [root]
    while pending:  # parents before their children, children in their order
        nodes.append(pending.pop(0))
        pending = nodes[-1].children + pending
    names = [node.name for node in nodes]
    if len(set(names)) != len(names):
        raise ValueError("two nodes share a name: %s" % sorted(name for name in set(names) if names.count(name) > 1))
    for node in nodes:
        entry = {}
        if node.children:
            entry["children"] = [names.index(child.name) for child in node.children]
        if node.mesh is not None:
            entry["mesh"] = len(meshes)
            meshes.append({"primitives": [primitive(store, node.mesh, run) for run in split(node.mesh, limit)],
                           "name": node.name})
        if node.translation is not None:
            entry["translation"] = rounded(node.translation)
        if node.rotation is not None:
            entry["rotation"] = rounded(node.rotation)
        entry.update(name=node.name, extensions={"ASOBO_unique_id": {"id": node.name}})
        listed.append(entry)
    moves = []
    for animation in animations:
        sampler = {"input": store.add("times", "f", [(time,) for time in animation.times], bounds=True),
                   "interpolation": "LINEAR", "output": store.add("turns", "f", animation.rotations)}
        channel = {"sampler": 0, "target": {"node": names.index(animation.node), "path": "rotation"}}
        moves.append({"channels": [channel], "samplers": [sampler], "name": animation.name})
    document = {"asset": {"version": "2.0", "generator": GENERATOR, "extensions": {
        "ASOBO_normal_map_convention": {"tangent_space_convention": "DirectX"}}},
        "extensionsUsed": list(EXTENSIONS), "scene": 0, "scenes": [{"nodes": [0]}], "nodes": listed}
    views, data = store.views()
    if meshes:
        document["meshes"] = meshes
    if views:
        document.update(accessors=store.accessors, bufferViews=views,
                        buffers=[{"uri": bin_name, "byteLength": len(data)}])
    if meshes:
        document.update(look(material))
    if moves:
        document["animations"] = moves
    return document, data


def text(document):
    """The document as the text of a .gltf file."""
    return json.dumps(document, indent="\t") + "\n"
