"""The levels of detail of one part: what each level leaves out and how far it is thinned.

The sim picks a level by how high the part's bounding sphere stands on the screen, and refuses a level with many
vertices while the part is small (CURVE in tools/model/modular.py). So each level is less than half as heavy as the one
before it. The last one, which the sim may show however small, is made in far.py.
"""
import dataclasses
import re

import numpy as np

from blender.export import layers, scene, shapes, tints


@dataclasses.dataclass(frozen=True)
class Level:
    share: float          # of the triangles of the nearest level
    detail: int           # objects with obj["detail"] this high or higher are left out
    smallest: float       # so are objects smaller than this share of the whole part: under two pixels
    decals: tuple         # the decals that stay
    materials: int        # how many materials stay at most: the smallest are painted as the largest
    moving: str = ""      # what still moves: names that match this expression
    dirty: float = 0.0    # metres: a node of its own that is smaller shows no dirt, which would be one more to draw


ALL = ("DECAL_RIVETS", "DECAL_SEAMS", "DECAL_LABELS", "DECAL_COCKPIT", "DECAL_LEGEND", "DECAL_DIRT",
       "DECAL_REGISTRATION", "DECAL_WORN_BODY", "DECAL_WORN_WINGS")
# Tuned until all parts together keep the limits in tools/model/model_files.py.
OUTSIDE = (Level(1.0, 9, 0.0, ALL, 99), Level(0.35, 2, 0.003, ALL, 40, dirty=2.0),
           Level(0.20, 1, 0.008, ("DECAL_LABELS", *ALL[-3:]), 20, dirty=9.0), Level(0.07, 1, 0.02, (), 6),
           Level(0.02, 1, 0.05, (), 4))
# Seen from the cockpit there is only the first. The others are what shows through the windows from outside.
YOKES = "YOKE|DOOR|SUN_VISOR"
INSIDE = (Level(1.0, 9, 0.0, ALL, 99), Level(0.12, 1, 0.02, (), 20, YOKES), Level(0.03, 1, 0.05, (), 8, YOKES),
          Level(0.01, 1, 0.10, (), 3, YOKES))
FEWEST = 400  # triangles: a level under this is not worth a file, the last one follows


def staying(items, level, whole):
    """The items of a level. What moves keeps its node; its mesh goes when it is too small to be seen."""
    found = []
    for one in items:
        shape = one.shape
        if shape is not None:
            decal = np.array([name.startswith("DECAL_") and name not in level.decals for name in shape.material], bool)
            gone = one.detail >= level.detail or shape.size() < level.smallest * whole
            if one.own and shape.size() < level.dirty:
                decal |= np.isin(shape.material.astype(str), list(layers.WORN.values()))
            shape = None if gone and not one.name.startswith("PROP_") else shape.only(~decal)
        still = one.clip and not re.search(level.moving, one.clip)
        dark = one.glow and not (shape is not None and len(shape))  # a lit word that is left out needs no node
        found.append(dataclasses.replace(one, shape=shape, own=one.own and not still and not dark,
                                         clip=None if still else one.clip))
    return found


def fewer_materials(items, most):
    """Paints the smallest surfaces with the largest one's material until `most` materials are left."""
    area = {}
    for one in items:
        if one.shape is not None and len(one.shape):
            sizes = one.shape.areas()
            for name in set(one.shape.material):
                area[name] = area.get(name, 0.0) + sizes[one.shape.material == name].sum()
    order = sorted((name for name in area if not name.startswith("TYRE_")), key=area.get, reverse=True)
    lost = set(order[most:])
    for one in items:
        for name in lost & set(one.shape.material if one.shape is not None else ()):
            tints.repaint(one.shape, name, order[0])
    return items


def triangles(items):
    return sum(len(one.shape) for one in items if one.shape is not None)


def make(things, plan, clickable=()):
    """The items of every level but the last, nearest first. Only the first has the unseen helpers."""
    everything = scene.gather(things, clickable)
    first = scene.farther(everything)
    whole = max(shapes.joined([one.shape.moved(one.place) for one in first if one.shape is not None]).size(), 1e-3)
    total, made = triangles(first), []
    for number, level in enumerate(plan):
        if level.share * total < FEWEST and number:
            break
        kept = staying(first if number else everything, level, whole)
        left, wanted = triangles(kept), level.share * total
        if number and left > wanted * 1.02:
            thinned = {one.name: wanted / left for one in kept if one.shape is not None and len(one.shape)}
            kept = staying(scene.farther(scene.gather(things, clickable, thinned)), level, whole)
        made.append(kept)
    return made
