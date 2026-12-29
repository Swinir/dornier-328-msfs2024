"""Reads the parts out of the Blender scene and arranges them as the nodes of a file.

Only what has to be a node of its own becomes one: what moves, what can be clicked, lamps, screens and panes of glass
(the sim sorts those by their middle). Everything else is melted into the nearest of these above it, or into one node
<PART>_STATIC, because each node costs the sim time.
"""
import dataclasses
import json
import re

import bpy
import numpy as np
from mathutils import Matrix, Vector

import datasheet
from blender.decals import ROWS, SHEET_ROWS
from blender.export import looks, shapes, tiles

# The model's origin is where flight_model.cfg takes it: 25 % of the mean chord, on the fuselage's centre line.
STATION_OF_NOSE = 1.500    # m behind the certificate's datum: .local/parts/drawings/findings.md
CENTRE_LINE = 1.213 - 1.470  # above the row of windows: centre line and row of windows above the keel, same drawings
PROPELLER = re.compile(r"PROP_[LR](_FAST)?$")  # the sim turns these nodes: engines.cfg names them
SEAMS = [ROWS[name][0] for name in ("seam", "seam riveted", "lap", "sealant", "hinge", "weld")]
LEGEND = "LEGEND"          # the property "glow" of a word or mark that lights by itself: panels/legends.py
OWN_NODE = ("glass", "windscreen", "light", "screen", looks.COLLISION, looks.OCCLUDER)


def origin():
    """The model's origin in Blender's axes."""
    behind = datasheet.get("geometry.mac_leading_edge_station", "m") + 0.25 * datasheet.get("geometry.mac_length", "m")
    return Vector((0.0, -(behind - STATION_OF_NOSE), CENTRE_LINE))


@dataclasses.dataclass
class Item:
    """One Blender object. `place` is where it stands on the aircraft in the sim's axes, without scale."""
    name: str
    above: str            # the object it hangs on, or None
    place: np.ndarray
    shape: shapes.Shape   # in its own axes; None for a pivot
    clip: str = None
    keys: list = None
    detail: int = 0
    own: bool = False     # a node of its own, whatever its size
    glow: str = None      # LEGEND, a word with a light of its own, or the knob that dims this lettering
    fast: bool = False


def at_rest(things):
    """Puts everything back to its rest, whatever pose the scene was left in."""
    for thing in things:
        if "rest" in thing:
            thing.matrix_basis = Matrix(json.loads(thing["rest"]))
    bpy.context.view_layer.update()


def helper(name):
    """The material of the unseen helper meshes that the sim finds by their name, or None."""
    if name in ("PANEL_COLLISION", "WINDSHIELD_COLLISION"):
        return looks.COLLISION
    return looks.OCCLUDER if name.endswith("OCCLUDER") else None


def farther(items):
    """The items for all levels but the nearest: without the unseen helpers, which belong in that one only and must
    not count as surface, and without the second texture coordinates, whose shade is only seen close by."""
    lost, found = {one.name for one in items if helper(one.name)}, []
    for one in items:
        if one.name not in lost:
            shape = one.shape and dataclasses.replace(one.shape, uv2=np.full_like(one.shape.uv2, np.nan))
            found.append(dataclasses.replace(one, shape=shape, above=None if one.above in lost else one.above))
    return found


def with_seams(shape):
    """The shape with every strip of a seam a second time, in the material that puts the dark line on the relief."""
    middle = shape.uv.reshape(-1, 3, 2)[:, :, 1].mean(axis=1)
    seams = (shape.material == "DECAL_RIVETS") & np.isin(np.floor(middle * SHEET_ROWS), SEAMS)
    if not seams.any():
        return shape
    line = shape.only(seams)
    line.material[:] = "DECAL_SEAMS"
    return shapes.joined([shape, line])


def leg_of(name):
    """Which leg a wheel or tyre belongs to, by its name: NOSE, LEFT or RIGHT."""
    for leg, sign in (("NOSE", "NOSE"), ("LEFT", r"LEFT|_L(_|$)"), ("RIGHT", r"RIGHT|_R(_|$)")):
        if re.search(sign, name):
            return leg
    raise ValueError("%s: no leg in its name (NOSE, LEFT, RIGHT, _L or _R)" % name)


def is_tyre(thing):
    return "TYRE" in thing.name and thing.type == "MESH"


def gather(things, clickable=(), ratios=None):
    """The objects as items. `ratios` gives, by name, the share of its triangles an object keeps."""
    changed = []
    for thing in things:
        ratio = (ratios or {}).get(thing.name, 1.0)
        if thing.type == "MESH" and ratio < 1.0 and len(thing.data.polygons) > 3:  # Blender thins no fewer
            less = thing.modifiers.new("export", "DECIMATE")
            less.ratio, less.use_collapse_triangulate = ratio, True
            changed.append((thing, less))
    graph = bpy.context.evaluated_depsgraph_get()
    back = Matrix.Translation(-origin())
    items = [item(thing, graph, back, clickable) for thing in things]
    for thing, less in changed:
        thing.modifiers.remove(less)
    names = {one.name for one in items}
    for one in items:
        if one.above not in names:
            one.above = None
    return items


def item(thing, graph, back, clickable):
    shape, own = None, thing.name in clickable or "clip" in thing or bool(PROPELLER.match(thing.name))
    place, turn, _ = (back @ thing.matrix_world).decompose()
    stand = Matrix.LocRotScale(place, turn, None)
    if thing.type == "MESH":
        shape = shapes.read(thing, graph).moved(shapes.turned(stand.inverted() @ back @ thing.matrix_world))
        shape = tiles.split(shape)
        if helper(thing.name):
            shape.material[:] = helper(thing.name)
        if is_tyre(thing):
            shape.material[:] = "TYRE_" + leg_of(thing.name)
            own = True
        for name in {one for one in shape.material if one.startswith("LIGHT_")}:
            shape.material[shape.material == name] = looks.lamp(name, thing.name)
        shape = with_seams(shape)
        own = own or any(looks.kind(name) in OWN_NODE for name in set(shape.material))
    if thing.get("glow") == LEGEND:
        shape.material[:] = "DECAL_LEGEND"
        own = thing.parent is None or thing.parent.get("glow") != LEGEND  # else it lights with the word it hangs on
    return Item(thing.name, thing.parent.name if thing.parent else None, shapes.turned(stand), shape,
                thing.get("clip"), json.loads(thing["keys"]) if "clip" in thing else None,
                int(thing.get("detail", 0)), own, thing.get("glow"), bool(thing.get("fast")))


@dataclasses.dataclass
class Branch:
    """A node of the file: what it is called, where it stands on its parent, its mesh and its movement."""
    name: str
    place: np.ndarray     # on its parent
    shape: shapes.Shape = None
    item: Item = None
    children: list = dataclasses.field(default_factory=list)

    def every(self):
        yield self
        for child in self.children:
            yield from child.every()


def tree(name, items):
    """The items as branches under one root that stands at the model's origin. Lettering that stands still is one node
    <PART>_LETTERS_<KNOB> for each knob that dims it."""
    by_name = {one.name: one for one in items}
    root, made, melted = Branch(name, np.eye(4)), {}, {}

    def holder(one):
        """The nearest object above that is a node of its own."""
        while one.above and not by_name[one.above].own:
            one = by_name[one.above]
        return one.above
    for one in items:
        above = one.name if one.own else holder(one)
        if one.shape is not None and len(one.shape):
            stand = by_name[above].place if above else np.eye(4)
            home = above or name + ("_LETTERS_" + one.glow if one.glow else "_STATIC")
            melted.setdefault(home, []).append(one.shape.moved(np.linalg.inv(stand) @ one.place))
    for one in items:
        if one.own:
            above = holder(one)
            stand = by_name[above].place if above else np.eye(4)
            made[one.name] = (above, Branch(one.name, np.linalg.inv(stand) @ one.place, item=one))
    for own, (above, branch) in made.items():
        (made[above][1] if above else root).children.append(branch)
        if own in melted:
            branch.shape = shapes.joined(melted[own])
    still = [home for home in sorted(melted, reverse=True) if home not in made]  # _STATIC before _LETTERS
    root.children[:0] = [Branch(home, np.eye(4), shapes.joined(melted[home])) for home in still]
    return root
