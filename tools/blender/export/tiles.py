"""Texture coordinates of repeating pictures. The sim keeps coordinates as 16-bit floats, which get coarse far from 0,
so each triangle is moved by whole repeats to near 0, and a triangle that is longer than that allows is cut.
"""
import dataclasses

import numpy as np

from blender.export import looks, textures

CELL = 4       # repeats: a triangle's middle lies within half of this of 0
LONGEST = 20   # repeats: with its middle there, no corner of a triangle this long lies more than 16 from 0


def placed(uv, material):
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


def split(shape):
    """The shape with every triangle cut in halves until no edge is longer than LONGEST repeats of its picture. An edge
    is always cut in its middle, by its length on the aircraft: so two triangles that share one cut it alike, and no
    crack opens between them."""
    while len(shape):
        most = np.array([(textures.tile(looks.base(name)) or np.inf) * LONGEST for name in shape.material])
        corners = shape.position.reshape(-1, 3, 3)
        lengths = np.linalg.norm(corners[:, [1, 2, 0]] - corners, axis=2)
        long = lengths.max(axis=1) > most * 1.0001
        if not long.any():
            break
        rows, start = np.nonzero(long)[0] * 3, lengths[long].argmax(axis=1)
        a, b, c = (rows + (start + at) % 3 for at in range(3))
        near, far = shape.corners(np.column_stack((a, b, c))), shape.corners(np.column_stack((a, b, c)))
        for field in ("position", "normal", "uv", "uv2", "colour"):
            given = getattr(shape, field)
            getattr(near, field)[1::3] = getattr(far, field)[0::3] = (given[a] + given[b]) / 2
        shape = type(shape)(*(np.concatenate([getattr(one, field.name) for one in (shape.only(~long), near, far)])
                              for field in dataclasses.fields(shape)))
    return shape
