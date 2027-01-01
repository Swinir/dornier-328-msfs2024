"""The paint kit's pictures: for each livery sheet a layered PSD and the same layers as PNG files, drawn from the built
aircraft so that they fit it. tools/model/pack_paintkit.py packs them into the ZIP that painters download.

  blender -b .local/parts/aircraft.blend -P tools/blender/textures/paintkit.py -- [FOLDER]

FOLDER is .local/paintkit without one. Lines follow the faces' texture coordinates, at the kit's 8192 pixels a side;
the fields (where paint lies, the shade, seams, the metre grid) are baked at half that and doubled.
"""
import math
import pathlib
import shutil
import sys

import bpy
import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[2]))
from blender import paint  # noqa: E402
from blender.textures import letters, pictures, template  # noqa: E402
from blender.textures.atlas import Atlas  # noqa: E402
from model import psd  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[3]
SIZE, BAKE = 8192, 4096    # pixels a side of the kit and of what is baked
PANES = ("CABIN_WINDOW", "WINDSCREEN")
# name in the kit, colour, opacity at most, hidden at first
LAYERS = (("not on the aircraft", (70, 70, 74), 255, False), ("paint area", (255, 255, 255), 255, False),
          ("your design", (0, 0, 0), 255, False), ("shading - hide before export", (0, 0, 0), 150, False),
          ("metre grid", (60, 130, 200), 170, True), ("faces", (150, 150, 150), 255, True),
          ("seams and hatches", (90, 90, 95), 255, False), ("windows", (40, 90, 140), 255, False),
          ("part edges", (20, 20, 20), 255, False), ("registration - leave free", (220, 40, 140), 120, False),
          ("names", (10, 10, 10), 255, False))


def twice(field):
    return field.repeat(SIZE // BAKE, 0).repeat(SIZE // BAKE, 1)


def drawn(segments, wide=2):
    """A mask of SIZE a side with the segments (rows of x0, y0, x1, y1 in pixels from the top left) drawn on it."""
    mask = np.zeros((SIZE, SIZE), bool)
    if not len(segments):
        return mask
    one, other = segments[:, :2], segments[:, 2:]
    counts = np.ceil(np.abs(other - one).max(1)).astype(int) + 1
    which = np.repeat(np.arange(len(segments)), counts)
    step = np.arange(counts.sum()) - np.repeat(np.cumsum(counts) - counts, counts)
    share = (step / np.maximum(counts - 1, 1)[which])[:, None]
    points = (one[which] + share * (other - one)[which]).astype(int)
    for aside in range(wide):
        for below in range(wide):
            mask[(points[:, 1] + below).clip(0, SIZE - 1), (points[:, 0] + aside).clip(0, SIZE - 1)] = True
    return mask


def edges(sheet, metres):
    """All edges of the faces that wear the sheet, and those that only one face of an object has: the parts' rims."""
    every, rims = [], []
    for thing in sorted(bpy.data.objects, key=lambda one: one.name):
        kinds = [slot.name.split(".")[0] for slot in thing.material_slots]
        if thing.type != "MESH" or sheet not in kinds:
            continue
        data, seen = thing.data, {}
        uv, turn = data.uv_layers["UV1"].data, thing.matrix_world
        for face in data.polygons:
            if kinds[min(face.material_index, len(kinds) - 1)] != sheet:
                continue
            places = [(uv[i].uv[0] * SIZE, (1 - uv[i].uv[1]) * SIZE) for i in face.loop_indices]
            solid = [turn @ data.vertices[i].co for i in face.vertices]
            true = max((a - b).length for a, b in zip(solid, solid[1:] + solid[:1]))
            if max(math.dist(a, b) for a, b in zip(places, places[1:] + places[:1])) > (2 * true + 0.05) * SIZE / metres:
                continue    # torn over the sheet by a mistake in its texture coordinates
            for a, b in zip(places, places[1:] + places[:1]):
                key = tuple(sorted(((round(a[0]), round(a[1])), (round(b[0]), round(b[1])))))
                seen[key] = seen.get(key, 0) + 1
                every.append((*a, *b))
        rims += [(*key[0], *key[1]) for key, count in seen.items() if count == 1]
    return np.array(every).reshape(-1, 4), np.array(rims).reshape(-1, 4)


def spots(atlas, points):
    """The kit's pixels (x, y from the top left) of points of the aircraft that lie on this sheet, or None for each."""
    found = [atlas.find(point, 0.08) for point in points]
    return [None if spot is None else (spot[1] * SIZE / BAKE, spot[0] * SIZE / BAKE) for spot in found]


def panes(atlas):
    """The outlines of the windows, from the rims of their panes."""
    segments = []
    for thing in bpy.data.objects:
        if thing.type != "MESH" or not any(slot.name.split(".")[0] in PANES for slot in thing.material_slots):
            continue
        data, count = thing.data, {}
        for face in data.polygons:
            for key in face.edge_keys:
                count[key] = count.get(key, 0) + 1
        points = [thing.matrix_world @ vertex.co for vertex in data.vertices]
        for (a, b), times in count.items():
            if times != 1:
                continue
            one, other = spots(atlas, [points[a], points[b]])
            if one and other and math.dist(one, other) < 0.5 * SIZE / (atlas.pixel * atlas.size):
                segments.append((*one, *other))
    return np.array(segments).reshape(-1, 4)


def registration(atlas):
    """Where the simulator writes the registration: the box of its decal on each side."""
    mask = np.zeros((SIZE, SIZE), bool)
    for thing in bpy.data.objects:
        if not thing.name.startswith("BODY_REGISTRATION"):
            continue
        found = [spot for spot in spots(atlas, [thing.matrix_world @ v.co for v in thing.data.vertices]) if spot]
        if found:
            across, down = (np.array(one).astype(int) for one in zip(*found))
            mask[down.min():down.max(), across.min():across.max()] = True
    return mask


def turned(atlas, x, y):
    """The quarter turn that stands a word upright on the aircraft at a place of the sheet (pixels of BAKE from the top
    left): up on a side, towards the nose on what is seen from above or below."""
    row, column = int(np.clip(y, 40, BAKE - 41)), int(np.clip(x, 40, BAKE - 41))
    window = np.s_[row - 40:row + 41, column - 40:column + 41]
    good = atlas.painted[window]
    for field in (atlas.up, -atlas.back):
        down, across = (np.gradient(np.where(good, field[window], np.nan), axis=axis) for axis in (0, 1))
        if np.isfinite(down).any() and np.isfinite(across).any():
            way = np.array((np.nanmedian(across), -np.nanmedian(down))) / atlas.pixel
            if np.linalg.norm(way) > 0.3:
                return round((math.atan2(way[1], way[0]) - math.pi / 2) / (math.pi / 2)) * math.pi / 2
    return 0.0


def names(atlas, sheet):
    """The parts' names, each standing as a word painted there would have to: how much of each pixel they cover."""
    dense, words = 1 / atlas.pixel, []
    for text, x, y in template.NOTES[sheet]:
        across, down = x * dense, BAKE - y * dense
        words.append({"text": text, "x": across, "y": y * dense, "high": 30, "wide": 900,
                      "turn": turned(atlas, across, down)})
    return twice(letters.draw(words, BAKE, BAKE, 8))


def masks(atlas, sheet, metres):
    """How far each layer covers each pixel, 0 to 255, in the order of LAYERS."""
    every, rims = edges(sheet, metres)
    painted = twice(atlas.painted)
    whole = np.ones((SIZE, SIZE), bool)
    return (whole, painted, ~whole, twice(1 - atlas.shade) * painted, twice(template.grid(atlas)),
            drawn(every, 1), twice(template.seams(atlas) & atlas.painted), drawn(panes(atlas), 4), drawn(rims, 3),
            registration(atlas), names(atlas, sheet))


def flat(level, known={}):
    """One channel of one colour all over."""
    if level not in known:
        known[level] = bytes([level]) * (SIZE * SIZE)
    return known[level]


def sheet_files(sheet, metres, folder):
    """Writes the PSD and the layers of one sheet."""
    atlas = Atlas(sheet, BAKE)
    layers, shown = [], [np.zeros((SIZE, SIZE), np.float32) for _ in range(3)]
    for (name, colour, most, hidden), mask in zip(LAYERS, masks(atlas, sheet, metres)):
        alpha = np.ascontiguousarray(np.rint(mask * np.float32(most)).astype(np.uint8))
        if not alpha.any() and name != "your design":
            continue    # no windows on the wings, say
        layers.append((name, hidden, [flat(level) for level in colour] + [memoryview(alpha)]))
        if not hidden:
            share = alpha / np.float32(255)
            for plane, level in zip(shown, colour):
                plane += share * (level - plane)
        rgba = np.empty((SIZE, SIZE, 4), np.uint8)
        rgba[..., :3], rgba[..., 3] = colour, alpha
        file = "DO328_%s_%s.png" % (sheet, name.split(" - ")[0].replace(" ", "_"))
        (folder / "layers" / file).write_bytes(pictures.png(rgba))
        print("  ", sheet, name, flush=True)
    merged = [memoryview(np.ascontiguousarray(np.rint(plane).astype(np.uint8))) for plane in shown]
    psd.write(folder / ("DO328_%s.psd" % sheet), SIZE, SIZE, layers, merged)


def make(folder):
    shutil.rmtree(folder / "layers", ignore_errors=True)    # a layer that is empty now must not stay from before
    (folder / "layers").mkdir(parents=True)
    for sheet, metres in (("PAINT_BODY", paint.BODY), ("PAINT_WINGS", paint.WINGS)):
        sheet_files(sheet, metres, folder)


if __name__ == "__main__":
    asked = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    make(pathlib.Path(asked[0]).resolve() if asked else ROOT / ".local" / "paintkit")
