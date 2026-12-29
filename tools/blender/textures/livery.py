"""The two livery sheets, painted on the finished scene: clean design, then everything that years of flying add.

make() bakes where each pixel lies on the aircraft (atlas.py), paints the design by place (design.py), lays the wear
over it (wear.py) and writes colour, occlusion with roughness and metal, and relief. Run as a script it does so on a
saved scene: blender -b FILE.blend -P tools/blender/textures/livery.py -- [--out FOLDER]
"""
import pathlib
import sys

import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2]))
from blender.textures import design, pictures, relief, wear  # noqa: E402
from blender.textures.atlas import Atlas  # noqa: E402
from blender.textures.baking import SHEETS  # noqa: E402

SIZE = 4096
GLOSS = 0.27


def sheet(name, size=SIZE):
    """Writes the pictures of one sheet. Gives their paths: none when no object of the scene has the material."""
    atlas = Atlas(name, size)
    if atlas.empty:
        return []
    coat = wear.Coat(atlas, design.paint(atlas), GLOSS)
    coat.weather()
    empty = ~atlas.near
    coat.rgb[empty], coat.rough[empty], coat.metal[empty] = design.WHITE, GLOSS, 0
    shadow = np.where(empty, 1.0, np.clip(atlas.shade, 0.15, 1))
    return [pictures.colour(name, coat.rgb), pictures.comp(name, shadow, coat.rough, coat.metal),
            pictures.normal(name, *relief.slopes(atlas, coat))]


def make():
    """Paints both sheets on the open scene. Gives the paths of the pictures."""
    return [path for name in SHEETS for path in sheet(name)]


if __name__ == "__main__":
    if "--out" in sys.argv:
        pictures.folder = pathlib.Path(sys.argv[sys.argv.index("--out") + 1]).resolve()
    for made in make():
        print("%s %.1f MB" % (made.name, made.stat().st_size / 1e6))
