"""Reads the glTF files that gltf.py writes: enough for the tests and for drawing pictures of a model."""
import struct

from .mesh import Mesh, join

WIDTHS = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}
CODES = {5126: "f", 5123: "H", 5125: "I", 5121: "B"}


def rows(document, data, number):
    """The rows of numbers that an accessor names."""
    accessor = document["accessors"][number]
    view = document["bufferViews"][accessor["bufferView"]]
    shape = "<%d%s" % (WIDTHS[accessor["type"]], CODES[accessor["componentType"]])
    step = view.get("byteStride", struct.calcsize(shape))
    start = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
    return [struct.unpack_from(shape, data, start + at * step) for at in range(accessor["count"])]


def parts(document, data):
    """Each node's mesh by the node's name, in the node's own coordinates, its primitives joined."""
    found = {}
    for node in document["nodes"]:
        if "mesh" not in node:
            continue
        pieces = []
        for primitive in document["meshes"][node["mesh"]]["primitives"]:
            indices = [row[0] for row in rows(document, data, primitive["indices"])]
            names = primitive["attributes"]
            pieces.append(Mesh(rows(document, data, names["POSITION"]), rows(document, data, names["NORMAL"]),
                               rows(document, data, names["TEXCOORD_0"]),
                               [tuple(indices[at:at + 3]) for at in range(0, len(indices), 3)]))
        found[node["name"]] = join(*pieces)
    return found


def times(a, b):
    """Two turns as one: b first, then a. Both as (x, y, z, w)."""
    ax, ay, az, aw = a
    bx, by, bz, bw = b
    return (aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx,
            aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz)


def turned(turn, point):
    """A point turned about the origin by a turn (x, y, z, w)."""
    x, y, z, w = turn
    return times(times(turn, tuple(point) + (0.0,)), (-x, -y, -z, w))[:3]


def placements(document, turns=None):
    """Where each node is in the world, as (turn, shift) by node number. turns gives some nodes, by name,
    another turn than the file's, as an animation would. Nodes are not scaled: the writer never does."""
    parent = {child: number for number, node in enumerate(document["nodes"]) for child in node.get("children", [])}
    found = {}

    def place(number):
        if number not in found:
            node = document["nodes"][number]
            turn = (turns or {}).get(node["name"], node.get("rotation", (0.0, 0.0, 0.0, 1.0)))
            shift = node.get("translation", (0.0, 0.0, 0.0))
            if number in parent:
                outer_turn, outer_shift = place(parent[number])
                shift = tuple(a + b for a, b in zip(outer_shift, turned(outer_turn, shift)))
                turn = times(outer_turn, turn)
            found[number] = (tuple(turn), tuple(shift))
        return found[number]

    return {number: place(number) for number in range(len(document["nodes"]))}


def triangles(document, data, names=None, turns=None):
    """The model's triangles in the world, each as three points. names keeps only those nodes' meshes."""
    meshes, where, found = parts(document, data), placements(document, turns), []
    for number, node in enumerate(document["nodes"]):
        if node["name"] not in meshes or (names is not None and node["name"] not in names):
            continue
        turn, shift = where[number]
        part = meshes[node["name"]]
        points = [tuple(a + b for a, b in zip(turned(turn, point), shift)) for point in part.positions]
        found += [(points[a], points[b], points[c]) for a, b, c in part.triangles]
    return found
