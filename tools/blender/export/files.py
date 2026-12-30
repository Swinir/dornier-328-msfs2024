"""Turns a tree of branches into one glTF document: nodes, meshes, materials, movements and the propellers' bones."""
import dataclasses

import numpy as np

from blender.export import clips, looks, shapes, textures
from blender.export.scene import PROPELLER
from model import document

WHEELS = {"TYRE_NOSE": "WHEEL_NOSE", "TYRE_LEFT": "WHEEL_LEFT", "TYRE_RIGHT": "WHEEL_RIGHT"}


@dataclasses.dataclass(frozen=True)
class Setting:
    """What a part's materials depend on besides their name."""
    inside: bool   # seen from the cockpit
    shade: str     # the picture with the part's baked shade, for meshes with second texture coordinates


def lay(made, branch, parent, setting, numbers):
    """Adds a branch and all it carries to the document. `numbers` collects each branch's node by its name."""
    at = made.node(branch.name, parent, *stand(branch.place))
    numbers[branch.name] = at
    if PROPELLER.match(branch.name) and any(child.item.clip for child in branch.children):
        skinned(made, branch, at, setting, numbers)
        return
    if branch.shape is not None and len(branch.shape):
        made.mesh(at, surfaces(made, branch.shape, setting))
    for child in branch.children:
        lay(made, child, at, setting, numbers)


def stand(place):
    """(translation, rotation) of a placement, None for what is nothing."""
    shift, turn = place[:3, 3], clips.quaternion(place)
    return (shift if np.abs(shift).max() > 1e-7 else None), (turn if np.abs(turn[:3]).max() > 1e-7 else None)


def surfaces(made, shape, setting, joints=None):
    """The primitives of a mesh for Document.mesh(). `joints` gives the bone of each triangle."""
    def look(name, attributes):
        return looks.entry(made, name, setting.inside, setting.shade if "TEXCOORD_1" in attributes else None)
    if joints is None:
        return [(look(name, attributes), attributes, indices)
                for name, attributes, indices, _ in shapes.primitives(shape)]
    found = []
    for bone in np.unique(joints):
        for name, attributes, indices, count in shapes.primitives(shape.only(joints == bone)):
            attributes["JOINTS_0"] = np.tile(np.array([bone, 0, 0, 0], "u1"), (count, 1)).tobytes()
            attributes["WEIGHTS_0"] = np.tile(np.array([1, 0, 0, 0], "<f4"), (count, 1)).tobytes()
            found.append((look(name, attributes), attributes, indices, count))
    return [merged(found)]


def merged(primitives):
    """Primitives of one material as one: the sim wants a propeller in a single piece."""
    if len({material for material, *_ in primitives}) != 1:
        raise ValueError("a propeller has more than one material")
    indices, base = [], 0
    for _, _, raw, count in primitives:
        indices.append(np.frombuffer(raw, "<u2") + base)
        base += count
    if base > document.LIMIT:
        raise ValueError("a propeller has %d vertices, %d fit in one piece" % (base, document.LIMIT))
    names = primitives[0][1]
    return (primitives[0][0], {name: b"".join(one[1][name] for one in primitives) for name in names},
            np.concatenate(indices).astype("<u2").tobytes())


def skinned(made, branch, root, setting, numbers):
    """A propeller: one mesh under its node, and beside it a bone for the hub and one for each blade. The sim turns the
    node, the clip PROP_PITCH_* turns the blades' bones."""
    blades = [child for child in branch.children if child.item.clip]
    pieces = [branch.shape] + [child.shape.moved(child.place) for child in blades]
    bone_of = np.concatenate([np.full(len(piece), at) for at, piece in enumerate(pieces)])
    mesh = made.node(branch.name + "_MESH", root)
    bones, back = [made.node(branch.name + "_HUB", root)], [np.eye(4).ravel(order="F")]
    for child in blades:
        numbers[child.name] = made.node(child.name, root, *stand(child.place))
        bones.append(numbers[child.name])
        back.append(np.linalg.inv(child.place).ravel(order="F"))
    skin = made.skin(branch.name + "_SKIN", root, bones, back)
    made.mesh(mesh, surfaces(made, shapes.joined(pieces), setting, bone_of), skin)


def tyre_slides(made):
    """{animation: slides} that turn the tyres: the sheet moves once along itself in one turn of the wheel."""
    found = {}
    for at, material in enumerate(made.materials):
        name = material["name"].removesuffix(looks.SHADED)
        if name in WHEELS:
            path = "materials/%d/extensions/ASOBO_material_UV_options/UVOffsetU" % at
            found[WHEELS[name]] = [(path, [0.0, clips.SECONDS], [(0.0,), (1.0,)])]
    return found


def build(tree, texture_folder, inside=False, moving=True):
    """The tree as a document.Document. Without `moving` nothing in it is animated."""
    made, numbers = document.Document(texture_folder), {}
    lay(made, tree, None, Setting(inside, textures.file_name(tree.name, "AO")), numbers)
    if moving:
        found, slides = clips.collect(tree.every()), tyre_slides(made)
        for name in sorted(set(found) | set(slides)):
            rows = [(numbers[branch.name], path, times, keys) for branch, path, times, keys in found.get(name, ())]
            made.animation(name, rows, slides.get(name, ()))
    return made
