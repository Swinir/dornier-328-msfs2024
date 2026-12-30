"""Writes a glTF document of any size from packed numbers: many materials, skins, several nodes in one animation.

gltf.py writes the placeholder from lists of numbers; the real aircraft has a thousand times as many, so here the
caller hands over packed bytes (a numpy array's or an array.array's). The form is the same: 16-bit indices, no
tangents, no samplers, `ASOBO_normal_map_convention` on the asset and `ASOBO_unique_id` on every node.
"""
import array
import json

from . import rules

GENERATOR = "Swinir/MSFS-Plane tools/model/document.py"
LIMIT = 65535  # the most vertices of one primitive: see gltf.py
CODES = {"f": 5126, "H": 5123, "B": 5121}
TYPES = {1: "SCALAR", 2: "VEC2", 3: "VEC3", 4: "VEC4", 16: "MAT4"}
# How each attribute of a vertex is stored: letter of the number's type, how many numbers. Colours are floats: none of
# the sample's files has the key `normalized`, which whole numbers would need.
ATTRIBUTES = {"POSITION": ("f", 3), "NORMAL": ("f", 3), "TEXCOORD_0": ("f", 2), "TEXCOORD_1": ("f", 2),
              "COLOR_0": ("f", 4), "JOINTS_0": ("B", 4), "WEIGHTS_0": ("f", 4)}


class Store:
    """The .bin being filled. Numbers of one shape lie together in one bufferView."""

    def __init__(self):
        self.stretches, self.accessors = {}, []

    def add(self, use, code, width, raw, bounds=False):
        """Appends packed numbers; returns their accessor's number. `use` keeps indices, vertices and keys apart."""
        size = array.array(code).itemsize * width
        if len(raw) % size or not raw:
            raise ValueError("%d bytes are not whole rows of %d" % (len(raw), size))
        key = (use, code, width)
        stretch = self.stretches.setdefault(key, bytearray())
        accessor = {"bufferView": list(self.stretches).index(key)}
        if stretch:
            accessor["byteOffset"] = len(stretch)
        accessor.update(componentType=CODES[code], count=len(raw) // size)
        if bounds:
            numbers = array.array(code, raw)
            accessor["max"] = [max(numbers[at::width]) for at in range(width)]
            accessor["min"] = [min(numbers[at::width]) for at in range(width)]
        accessor["type"] = TYPES[width]
        stretch += raw
        self.accessors.append(accessor)
        return len(self.accessors) - 1

    def views(self):
        """The bufferViews, each starting on a multiple of four bytes, and the whole .bin."""
        whole, views = bytearray(), []
        for (use, code, width), stretch in self.stretches.items():
            view = {"buffer": 0, "byteOffset": len(whole), "byteLength": len(stretch)}
            if use == "vertex":
                view["byteStride"] = array.array(code).itemsize * width
            views.append(view)
            whole += stretch + bytes(-len(stretch) % 4)
        return views, bytes(whole)


def floats(rows):
    """Rows of numbers packed as 32-bit floats at six decimals, never minus zero."""
    return array.array("f", [round(float(value), 6) + 0.0 for row in rows for value in row]).tobytes()


class Document:
    """A glTF document that grows: materials and nodes first, then what names them."""

    def __init__(self, texture_folder=""):
        self.folder, self.store = texture_folder, Store()
        self.nodes, self.meshes, self.materials, self.skins, self.animations = [], [], [], [], []
        self.pictures = []

    def texture(self, file):
        """The number of the texture that shows this picture."""
        if file not in self.pictures:
            self.pictures.append(file)
        return self.pictures.index(file)

    def material(self, entry):
        """The number of a material, given as the document lists it."""
        if entry not in self.materials:
            self.materials.append(entry)
        return self.materials.index(entry)

    def node(self, name, parent=None, translation=None, rotation=None):
        """Adds a node and returns its number. Without a parent it is a root of the scene."""
        entry = {"name": name, "extensions": {"ASOBO_unique_id": {"id": name}}}
        for key, value in (("translation", translation), ("rotation", rotation)):
            if value is not None:
                entry[key] = [round(float(number), 6) + 0.0 for number in value]
        self.nodes.append(entry)
        if parent is not None:
            self.nodes[parent].setdefault("children", []).append(len(self.nodes) - 1)
        return len(self.nodes) - 1

    def mesh(self, node, primitives, skin=None):
        """Gives a node its mesh. A primitive is (number of its material, {attribute: packed bytes}, packed 16-bit
        indices)."""
        listed = []
        for material, attributes, indices in primitives:
            names = {name: self.store.add("vertex", *ATTRIBUTES[name], raw, bounds=name == "POSITION")
                     for name, raw in attributes.items()}
            listed.append({"attributes": names, "indices": self.store.add("index", "H", 1, indices), "mode": 4,
                           "material": material})
        self.meshes.append({"primitives": listed, "name": self.nodes[node]["name"]})
        self.nodes[node]["mesh"] = len(self.meshes) - 1
        if skin is not None:
            self.nodes[node]["skin"] = skin

    def skin(self, name, skeleton, joints, back):
        """Adds the bones of a mesh. `back` has 16 numbers a bone, column by column: from the mesh to the bone. The
        sim ignores them and takes the bones as they stand in the file, so they must agree with that."""
        self.skins.append({"name": name, "skeleton": skeleton, "joints": list(joints),
                           "inverseBindMatrices": self.store.add("key", "f", 16, floats(back))})
        return len(self.skins) - 1

    def animation(self, name, channels, slides=()):
        """Adds an animation. A channel is (node, "rotation" or "translation", times, rows). A slide moves a number of
        a material: (its path in the document, times, rows of one number)."""
        samplers, entry = [], {"channels": [], "samplers": None, "name": name}

        def sampler(times, rows):
            samplers.append({
                "input": self.store.add("key", "f", 1, floats([(time,) for time in times]), bounds=True),
                "interpolation": "LINEAR", "output": self.store.add("key", "f", len(rows[0]), floats(rows))})
            return len(samplers) - 1
        for node, path, times, rows in channels:
            entry["channels"].append({"sampler": sampler(times, rows), "target": {"node": node, "path": path}})
        if slides:
            entry["extensions"] = {"ASOBO_property_animation": {"channels": [
                {"sampler": sampler(times, rows), "target": target} for target, times, rows in slides]}}
        entry["samplers"] = samplers
        self.animations.append(entry)

    def finish(self, bin_name):
        """The document as a dict, and the bytes of the .bin."""
        children = {child for node in self.nodes for child in node.get("children", ())}
        document = {"asset": {"version": "2.0", "generator": GENERATOR, "extensions": {
            "ASOBO_normal_map_convention": {"tangent_space_convention": "DirectX"}}},
            "scene": 0, "scenes": [{"nodes": [at for at in range(len(self.nodes)) if at not in children]}],
            "nodes": self.nodes}
        views, data = self.store.views()
        lists = {"meshes": self.meshes, "materials": self.materials, "skins": self.skins,
                 "animations": self.animations, "accessors": self.store.accessors, "bufferViews": views,
                 "textures": [{"source": at, "name": file.rsplit(".", 1)[0]} for at, file in enumerate(self.pictures)],
                 "images": [{"uri": self.folder + file} for file in self.pictures]}
        document.update({name: entries for name, entries in lists.items() if entries})
        if data:
            document["buffers"] = [{"uri": bin_name, "byteLength": len(data)}]
        document["extensionsUsed"] = sorted(rules.extensions(document))
        return document, data


def write(folder, name, made):
    """Writes what finish() returned as <name>.gltf and <name>.bin. Indented, as gltf.py's are: a person can read it."""
    document, data = made
    folder.mkdir(parents=True, exist_ok=True)
    (folder / (name + ".gltf")).write_text(json.dumps(document, indent="\t") + "\n", encoding="utf-8", newline="\n")
    if data:
        (folder / (name + ".bin")).write_bytes(data)
