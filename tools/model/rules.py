"""The rules of glTF 2.0 that a written model must keep, and the two the sim adds for its own models.

problems() names what is wrong with a document and its .bin. Nothing means the file is well formed; it does not
mean that the sim accepts it.
"""
import math

from .reader import CODES, WIDTHS, rows

SIZES = {"f": 4, "H": 2, "I": 4, "B": 1}


def problems(document, data):
    """What is wrong, as sentences."""
    found = []
    lists = {kind: document.get(plural, []) for kind, plural in (
        ("accessor", "accessors"), ("bufferView", "bufferViews"), ("buffer", "buffers"), ("node", "nodes"),
        ("mesh", "meshes"), ("material", "materials"), ("texture", "textures"), ("image", "images"))}

    def names(what, number, kind):
        """Whether a number names an item of a list; says so when it does not."""
        if isinstance(number, int) and 0 <= number < len(lists[kind]):
            return True
        found.append("%s names %s %s, which is not there" % (what, kind, number))
        return False

    for at, buffer in enumerate(lists["buffer"]):
        if buffer["byteLength"] != len(data):
            found.append("buffer %d says %d bytes and the .bin has %d" % (at, buffer["byteLength"], len(data)))
    for at, view in enumerate(lists["bufferView"]):
        if names("bufferView %d" % at, view["buffer"], "buffer") and \
                view.get("byteOffset", 0) + view["byteLength"] > len(data):
            found.append("bufferView %d runs past the end of its buffer" % at)
        if "byteStride" in view and (view["byteStride"] % 4 or not 4 <= view["byteStride"] <= 252):
            found.append("bufferView %d: a byteStride is a multiple of 4 from 4 to 252" % at)
    readable = set()
    for at, accessor in enumerate(lists["accessor"]):
        if not names("accessor %d" % at, accessor["bufferView"], "bufferView"):
            continue
        view = lists["bufferView"][accessor["bufferView"]]
        size = SIZES[CODES[accessor["componentType"]]]
        whole = size * WIDTHS[accessor["type"]]
        if accessor.get("byteOffset", 0) % size or (view.get("byteOffset", 0) + accessor.get("byteOffset", 0)) % size:
            found.append("accessor %d is not aligned to its %d-byte numbers" % (at, size))
        last = accessor.get("byteOffset", 0) + (accessor["count"] - 1) * view.get("byteStride", whole) + whole
        if accessor["count"] < 1 or last > view["byteLength"]:
            found.append("accessor %d runs past the end of its view" % at)
            continue
        readable.add(at)
        if "min" in accessor or "max" in accessor:
            real = rows(document, data, at)
            width = range(WIDTHS[accessor["type"]])
            if accessor.get("min") != [min(row[k] for row in real) for k in width] or \
                    accessor.get("max") != [max(row[k] for row in real) for k in width]:
                found.append("accessor %d: min and max do not match the data" % at)

    def unit_rows(what, number):
        if any(abs(math.sqrt(math.fsum(value * value for value in row)) - 1) > 1e-4
               for row in rows(document, data, number)):
            found.append("%s: not every row has length 1" % what)

    for at, part in enumerate(lists["mesh"]):
        for primitive in part["primitives"]:
            what = "mesh %d (%s)" % (at, part.get("name"))
            used = [primitive.get("indices")] + list(primitive["attributes"].values())
            if not all([names(what, number, "accessor") for number in used]) or not set(used) <= readable:
                continue
            names(what, primitive.get("material"), "material")
            counts = {lists["accessor"][number]["count"] for number in primitive["attributes"].values()}
            position = lists["accessor"][primitive["attributes"]["POSITION"]]
            if len(counts) != 1:
                found.append("%s: its attributes have different counts" % what)
            if "min" not in position or "max" not in position:
                found.append("%s: its positions have no min and max" % what)
            if "NORMAL" in primitive["attributes"]:
                unit_rows(what + " normals", primitive["attributes"]["NORMAL"])
            indices = [row[0] for row in rows(document, data, primitive["indices"])]
            if len(indices) % 3:
                found.append("%s: its indices are not whole triangles" % what)
            for index in sorted(set(indices)):
                if index >= min(counts) or index == 65535:
                    found.append("%s: index %d is past its %d vertices" % (what, index, min(counts)))
                    break
    parents, ids = {}, []
    for at, node in enumerate(lists["node"]):
        if "mesh" in node:
            names("node %d" % at, node["mesh"], "mesh")
        for child in node.get("children", []):
            if names("node %d" % at, child, "node") and parents.setdefault(child, at) != at:
                found.append("node %d has two parents" % child)
        ids.append(node.get("extensions", {}).get("ASOBO_unique_id", {}).get("id"))
        if not ids[-1]:
            found.append("node %d (%s) has no ASOBO_unique_id" % (at, node.get("name")))
    found += ["the id %s is used more than once" % name for name in sorted({i for i in ids if i and ids.count(i) > 1})]
    for scene in document.get("scenes", []):
        for number in scene["nodes"]:
            names("a scene", number, "node")
    for at, material in enumerate(lists["material"]):
        surface = material.get("pbrMetallicRoughness", {})
        for texture in (surface.get("baseColorTexture"), surface.get("metallicRoughnessTexture"),
                        material.get("occlusionTexture"), material.get("normalTexture")):
            if texture is not None:
                names("material %d" % at, texture["index"], "texture")
    for at, texture in enumerate(lists["texture"]):
        names("texture %d" % at, texture["source"], "image")
    for animation in document.get("animations", []):
        what = "animation %s" % animation.get("name")
        for channel in animation["channels"]:
            names(what, channel["target"]["node"], "node")
            sampler = animation["samplers"][channel["sampler"]]
            if not all([names(what, sampler[end], "accessor") for end in ("input", "output")]) or \
                    not {sampler["input"], sampler["output"]} <= readable:
                continue
            keys = [row[0] for row in rows(document, data, sampler["input"])]
            if keys != sorted(set(keys)) or keys[0] < 0 or "min" not in lists["accessor"][sampler["input"]]:
                found.append("%s: its times must rise from 0 or later, with min and max" % what)
            if lists["accessor"][sampler["output"]]["count"] != len(keys):
                found.append("%s: it has %d times and another number of keys" % (what, len(keys)))
            if channel["target"]["path"] == "rotation":
                unit_rows(what + " rotations", sampler["output"])
    used = sorted(extensions({key: value for key, value in document.items() if key != "extensionsUsed"}))
    if sorted(document.get("extensionsUsed", [])) != used:
        found.append("extensionsUsed must list the extensions the file uses: %s" % ", ".join(used))
    return found


def extensions(value):
    """The names of the extensions used anywhere in a document."""
    found = set()
    for key, inner in value.items() if isinstance(value, dict) else enumerate(value):
        if key == "extensions":
            found |= set(inner)
        if isinstance(inner, (dict, list)):
            found |= extensions(inner)
    return found
