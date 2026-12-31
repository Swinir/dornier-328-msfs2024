"""Writes the aircraft's textures. Run from the repository's top:

  blender -b --factory-startup --python-exit-code 1 -P tools/blender/textures/make.py -- [names] [--out FOLDER]

FOLDER is .local/parts/export/aircraft/common/texture without --out: build_aircraft.py writes there too.
Names are materials (STEEL, DECAL_RIVETS, ...); without any it writes all that need no scene. The livery sheets and
the labels depend on the objects of the aircraft: the build script calls livery.make() and labels.make() on its scene.
Same input, same bytes.
"""
import pathlib
import sys
import time

import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2]))
from blender.export.textures import TEXTURES  # noqa: E402
from blender.textures import dirt, glass, pictures, propeller, rivets, screens, tiles, tyre  # noqa: E402


def empty(name):
    """A picture of nothing: what the simulator has not written yet must not be seen."""
    return [pictures.colour(name, np.zeros((8, 8, 3), np.float32), np.zeros((8, 8), np.float32))]


SHEETS = {"DECAL_RIVETS": rivets.make, "DECAL_SEAMS": rivets.seams, "DECAL_DIRT": dirt.make, "TYRE": tyre.make,
          "PROPELLER": propeller.make, "WINDSCREEN": glass.windscreen, "CABIN_WINDOW": glass.cabin,
          "DECAL_REGISTRATION": empty}
FROM_SCENE = ("PAINT_BODY", "PAINT_WINGS", "DECAL_WORN_BODY", "DECAL_WORN_WINGS", "DECAL_LABELS", "DECAL_COCKPIT",
              "TOUCHED")
WANTED = [name for name, row in TEXTURES.items() if row["maps"] and name not in FROM_SCENE]


def maker(name):
    """The function that draws a material's pictures."""
    if name in tiles.MAKERS:
        return tiles.make
    if name.startswith("SCREEN_"):    # SCREEN_IDLE: one switched-off picture that all screens can borrow
        return screens.make
    return SHEETS[name]


def main(args):
    if "--out" in args:
        at = args.index("--out")
        pictures.folder = pathlib.Path(args[at + 1]).resolve()
        del args[at:at + 2]
    for name in args or WANTED:
        start = time.time()
        made = maker(name)(name)
        size = sum(path.stat().st_size for path in made)
        print("%-16s %d files %6.1f MB %5.1f s" % (name, len(made), size / 1e6, time.time() - start), flush=True)


if __name__ == "__main__":
    main(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
