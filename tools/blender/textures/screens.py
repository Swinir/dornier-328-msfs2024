"""One dark picture for all SCREEN_ materials: a display that is switched off. Without it a screen shines plain white
until the instruments exist. All screens can borrow it, since their texture coordinates run from 0 to 1."""
import numpy as np

from blender.textures import noise, pictures
from blender.textures.tile import Tile, mix, shade

SIZE = 512


def make(name):
    """The switched-off glass: almost black, a dead rim round the picture, dust and a wiped finger mark."""
    tile = Tile(name, SIZE, 0.18)
    x, y = noise.grid(SIZE)
    edge = np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y))
    inside = noise.step(edge, 0.018, 0.026)
    film = noise.step(tile.cloud("film", 8, 90, 1.5), -0.6, 3.0)
    rgb = shade(np.full((SIZE, SIZE, 3), 0.0075, np.float32) * np.float32((0.85, 0.95, 1.15)), (inside, 0.55))
    rgb = mix(rgb, (0.10, 0.10, 0.095), tile.dust(0.06))
    glow = (0.0011 + 0.0009 * noise.step(0.10 - edge, 0, 0.10)) * inside    # what is left of the tube's own light
    rough = 0.10 + 0.10 * film + 0.16 * tile.touches(120)
    return [pictures.colour(name, rgb), pictures.comp(name, 1.0, rough, 0.0),
            pictures.light(name, glow[..., None] * np.float32((0.75, 0.9, 1.0)))]
