"""What lies over a skin a second time in another material: the dark line on its seams, and the dirt over its paint."""
import numpy as np

from blender.decals import ROWS, SHEET_ROWS
from blender.export import shapes

SEAMS = [ROWS[name][0] for name in ("seam", "seam riveted", "lap", "sealant", "hinge", "weld")]
WORN = {"PAINT_BODY": "DECAL_WORN_BODY", "PAINT_WINGS": "DECAL_WORN_WINGS"}    # the dirt over each sheet of the livery
DIRT = "_WORN"    # ends the name of the node with the dirt over another: data/model-behaviours.json looks for it
LIFT = 0.0003     # metres from the paint to its dirt, which lies under rivets and letters


def with_seams(shape):
    """The shape with every strip of a seam a second time, in the material that puts the dark line on the relief."""
    middle = shape.uv.reshape(-1, 3, 2)[:, :, 1].mean(axis=1)
    seams = (shape.material == "DECAL_RIVETS") & np.isin(np.floor(middle * SHEET_ROWS), SEAMS)
    if not seams.any():
        return shape
    line = shape.only(seams)
    line.material[:] = "DECAL_SEAMS"
    return shapes.joined([shape, line])


def with_dirt(shape):
    """The shape with all that wears the livery a second time, a little above it, in the material of the dirt."""
    painted = np.isin(shape.material.astype(str), list(WORN))
    if not painted.any():
        return shape
    layer = shape.only(painted)
    layer.material[:] = [WORN[name] for name in layer.material]
    layer.position[:] += layer.normal * LIFT
    layer.uv2[:] = layer.colour[:] = np.nan
    return shapes.joined([shape, layer])


def parted(shape):
    """{"": all but the dirt, DIRT: the dirt}, without what is empty: the sim shows the dirt by a node of its own."""
    dirt = np.isin(shape.material.astype(str), list(WORN.values()))
    return {end: shape.only(mask) for end, mask in (("", ~dirt), (DIRT, dirt)) if mask.any()}
