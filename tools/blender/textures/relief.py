"""The light relief of the painted skin: sheet metal that sinks a little between frames and stringers, orange peel."""
import numpy as np

from blender.textures import noise, pictures
from blender.textures.places import FRAME, FRAME_23, RIB, STRINGER

DEEP = 0.00040    # metres: more than real, or an 8-bit picture could not hold it


def dents(along, across, name):
    """Heights of sheet metal held at whole numbers of `along` and `across`: each bay sinks by a chance amount."""
    chance = noise.dice(name).normal(-0.7, 0.45, (97, 89)).astype(np.float32)
    bay = chance[np.floor(along).astype(int) % 97, np.floor(across).astype(int) % 89]
    return DEEP * bay * (np.sin(np.pi * along) * np.sin(np.pi * across)) ** 2


def slopes(atlas, coat):
    """How steep the skin's relief is, across and up the sheet."""
    size, aside = atlas.size, np.abs(atlas.side)
    round_ = (np.arange(size, dtype=np.float32)[::-1, None] + 0.5) * atlas.pixel
    body = atlas.belongs(lambda name: name.startswith("BODY_SKIN"))
    wing = atlas.belongs(lambda name: name == "WING_FIXED")
    # the cabin's metal skin; behind 14.6 m and on the fairings it is composite and stays smooth
    metal = body * noise.step(atlas.back, 2.9, 3.4) * (1 - noise.step(atlas.back, 14.0, 14.6))
    metal = metal * noise.step(atlas.up, -0.95, -0.75) * (1 - noise.step(atlas.up, 0.85, 1.0))
    height = metal * dents((atlas.back - FRAME_23) / FRAME, np.broadcast_to(round_ / STRINGER, metal.shape), "body")
    spar = wing * noise.step(atlas.back, 8.0, 8.1) * (1 - noise.step(atlas.back, 9.05, 9.15))
    height += spar * 0.7 * dents(aside / RIB, atlas.back / 0.13, "wing")
    height -= 0.00005 * coat.chips
    across, up = pictures.slopes(height, atlas.pixel, (False, False))
    peel = noise.cloud(size, "livery peel", size / 40, size / 7, 0.7)
    more = pictures.slopes(peel, 1.0, (False, False))
    strength = 0.0045 / more[0].std()
    whole = atlas.painted.copy()
    for step, axis in ((1, 0), (-1, 0), (1, 1), (-1, 1)):
        whole &= np.roll(atlas.owner, step, axis) == atlas.owner
    return tuple(np.where(whole, np.clip(one, -0.2, 0.2) + strength * other, 0)
                 for one, other in zip((across, up), more))
