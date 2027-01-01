"""Flat pictures for painters of liveries: outlines of all parts, seams and openings over a grid of one metre.

  blender -b FILE.blend -P tools/blender/textures/template.py -- FOLDER

writes DO328_PAINT_BODY_TEMPLATE.png and DO328_PAINT_WINGS_TEMPLATE.png of the aircraft in that file into the folder.
A quick look at a sheet. The kit that painters download is drawn by paintkit.py, with these lines among its layers.
"""
import pathlib
import sys

import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2]))
from blender import paint  # noqa: E402
from blender.textures import letters, pictures, sources  # noqa: E402
from blender.textures.atlas import Atlas  # noqa: E402

SIZE = 4096
PAPER, PART, GRID = 0.36, 0.86, 0.10    # sRGB greys; GRID is how much darker the grid's lines are
NOTES = {"PAINT_BODY": (("NOSE", 0.9, 3.95), ("BODY FRONT HALF - LEFT SIDE", 7.2, 1.6), ("TOP", 7.2, 4.0),
                        ("BODY FRONT HALF - RIGHT SIDE", 7.2, 6.4), ("BODY REAR HALF - LEFT SIDE", 7.2, 9.6),
                        ("TOP", 5.0, 12.4), ("BODY REAR HALF - RIGHT SIDE", 7.2, 14.4)),
         "PAINT_WINGS": tuple((name.upper(), left + wide / 2, bottom + min(high / 2, 1.5))
                              for name, (left, bottom, wide, high) in paint.ZONES.items() if name != "small parts")}


def outlines(atlas):
    """1 on the rim of every part."""
    drawn = np.zeros(atlas.owner.shape, bool)
    owner = np.where(atlas.painted, atlas.owner, -1)
    for step, axis in ((1, 0), (-1, 0), (1, 1), (-1, 1)):
        drawn |= np.roll(owner, step, axis) != owner
    return drawn


def seams(atlas):
    """1 along the seams, lines of fasteners and joints that the decals draw."""
    drawn = np.zeros(atlas.owner.shape, bool)
    for place, _ in sources.seams():
        spot = atlas.find(place, 0.03)
        if spot is not None:
            drawn[max(0, spot[0] - 1):spot[0] + 1, max(0, spot[1] - 1):spot[1] + 1] = True
    return drawn


def grid(atlas):
    """1 on lines a metre apart, counted on the aircraft: behind the nose, aside and up."""
    drawn = np.zeros(atlas.owner.shape, bool)
    for field in (atlas.back, atlas.side, atlas.up):
        metre = np.floor(field)
        for axis in (0, 1):
            drawn |= np.abs(np.roll(metre, 1, axis) - metre) == 1
    return drawn & atlas.painted


def draw(name, folder):
    """Writes the template of one sheet and gives its path."""
    atlas = Atlas(name, SIZE)
    grey = np.where(atlas.painted, PART * (0.75 + 0.25 * atlas.shade), PAPER)
    grey = grey - GRID * grid(atlas)
    grey = np.where(seams(atlas), 0.45, grey)
    grey = np.where(outlines(atlas), 0.05, grey)
    dense = 1 / atlas.pixel
    words = [{"text": text, "x": x * dense, "y": y * dense, "high": 30, "wide": 900} for text, x, y in NOTES[name]]
    grey = grey * (1 - 0.75 * letters.draw(words, SIZE, SIZE, 8))
    path = folder / ("DO328_%s_TEMPLATE.png" % name)
    path.write_bytes(pictures.png(pictures.bytes_of(grey)))
    return path


if __name__ == "__main__":
    for sheet in NOTES:
        print(draw(sheet, pathlib.Path(sys.argv[sys.argv.index("--") + 1]).resolve()))
