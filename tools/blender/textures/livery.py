"""The two livery sheets, painted on the finished scene, and the layer of dirt that lies over them in any livery.

atlas.py finds where each pixel lies on the aircraft. A scheme of design.py gives the clean colour of each place, in
strips, so that it needs little memory. wear.py gives the dirt, a picture for each sheet that the sim shows more or less
of. The pictures have 4096 pixels a side, the largest size that the sim's documentation lists; --fine makes the colour
twice as fine, for who has the video memory. Run as a script it draws one scheme on a saved scene:
  blender -b FILE.blend -P tools/blender/textures/livery.py -- [--scheme NAME] [--sheet NAME] [--fine] [--out FOLDER]
"""
import argparse
import pathlib
import sys

import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2]))
from blender.export.layers import WORN  # noqa: E402
from blender.textures import design, pictures, relief, wear  # noqa: E402
from blender.textures.atlas import Atlas  # noqa: E402
from blender.textures.baking import SHEETS  # noqa: E402

SCHEME = "blank"     # what the aircraft wears without a livery
SIZE = 4096          # pixels a side, 4 mm each
FINE = 2             # with --fine the colour has so many times as many each way
STRIP, RIM = 512, 4  # rows of the atlas that are coloured at a time, and how many more are looked at on both sides
GLOSS = 0.15         # roughness: the paint mirrors the ladder and the clouds on photo 2315833
JUMP = 0.05          # metres between neighbours: more is the border of two parts, where nothing is blended


def finer(field):
    """Twice as many pixels each way, blended, but not over the border of two parts."""
    for axis in (0, 1):
        ahead, behind = np.roll(field, -1, axis) - field, np.roll(field, 1, axis) - field
        pair = [field + 0.25 * np.where(np.abs(step) < JUMP, step, 0) for step in (behind, ahead)]
        shape = list(field.shape)
        shape[axis] *= 2
        field = np.stack(pair, axis + 1).reshape(shape)
    return field


class Strip:
    """Some rows of the atlas, finer: what a scheme asks of an atlas."""

    def __init__(self, atlas, rows, fine):
        self.names, self.rows = atlas.names, rows
        more = finer if fine > 1 else np.asarray
        self.back, self.side, self.up = (more(one[rows]) for one in (atlas.back, atlas.side, atlas.up))
        self.owner, self.near = (one[rows].repeat(fine, 0).repeat(fine, 1) for one in (atlas.owner, atlas.near))

    belongs = Atlas.belongs


def colours(atlas, scheme, tone, fine):
    """The clean colour of the whole sheet as the bytes of a picture, `fine` times as large as the atlas."""
    whole = np.empty((atlas.size * fine, atlas.size * fine, 3), np.uint8)
    for top in range(0, atlas.size, STRIP):
        rows = np.arange(top - RIM, min(top + STRIP, atlas.size) + RIM)
        strip = Strip(atlas, rows.clip(0, atlas.size - 1), fine)
        rgb = design.SCHEMES[scheme](strip) * tone[strip.rows].repeat(fine, 0).repeat(fine, 1)[..., None]
        rgb[~strip.near] = design.WHITE
        inner = np.s_[RIM * fine:-RIM * fine]
        whole[top * fine:min(top + STRIP, atlas.size) * fine] = pictures.bytes_of(pictures.to_srgb(rgb[inner]))
    return whole


def paint(name, atlas, scheme=SCHEME, fine=1):
    """Writes the pictures of one sheet in a scheme and gives their paths."""
    tone, rough = wear.panels(atlas)
    shadow = np.where(atlas.near, np.clip(atlas.shade, 0.15, 1), 1)
    return [pictures.write(name, "ALBD", colours(atlas, scheme, tone, fine)),
            pictures.comp(name, shadow, GLOSS + rough, 0.0), pictures.normal(name, *relief.slopes(atlas))]


def dirt(name, atlas):
    """Writes the pictures of the dirt over one sheet and gives their paths."""
    coat = wear.Coat(atlas)
    coat.weather()
    rgb, rough, metal, share = coat.finished()
    return [pictures.colour(WORN[name], rgb, share * atlas.near), pictures.comp(WORN[name], 1.0, rough, metal)]


def make(scheme=SCHEME, sheets=tuple(SHEETS), fine=1):
    """Paints the sheets on the open scene. Gives the paths of the pictures: none for a sheet that nothing wears."""
    made = []
    for name in sheets:
        atlas = Atlas(name, SIZE)
        if not atlas.empty:
            made += paint(name, atlas, scheme, fine) + dirt(name, atlas)
    return made


if __name__ == "__main__":
    reader = argparse.ArgumentParser(prog="livery.py")
    reader.add_argument("--scheme", choices=design.SCHEMES, default=SCHEME)
    reader.add_argument("--sheet", choices=SHEETS, action="append")
    reader.add_argument("--fine", action="store_true")
    reader.add_argument("--out", type=pathlib.Path, default=pictures.folder)
    asked = reader.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    pictures.folder = asked.out.resolve()
    for file in make(asked.scheme, asked.sheet or tuple(SHEETS), FINE if asked.fine else 1):
        print("%s %.1f MB" % (file.name, file.stat().st_size / 1e6))
