"""The tiles that the screens read: avionics/src/kit/terrain/.

A tile is a square of `side` degrees, named by its south-west corner, its samples from the north-west, row by row.
For each sample it holds the height in steps of STEP metres and what is there: 0 water, 1 land, 2 town. The file is
raw deflate of three strings of bytes: the high and then the low bytes of each height's step from its left neighbour
(the first of a row from 0), and the kinds. index.json says which tiles there are; a tile that is not there is sea."""
import array
import itertools
import json
import operator
import zlib

from terrain import shapes

STEP = 8
"""Metres above which a sample counts as land although Natural Earth's land leaves it out: a small island."""
ISLAND = 5


def name(lat, lon):
    return "%s%02d%s%03d" % ("NS"[lat < 0], abs(lat), "EW"[lon < 0], abs(lon))


def pack(heights, kinds, wide):
    """The file of a tile: `heights` in steps, `wide` samples a row."""
    steps = array.array("H", ((now - (0 if at % wide == 0 else heights[at - 1])) & 0xFFFF
                              for at, now in enumerate(heights)))
    flat = steps.tobytes()
    packer = zlib.compressobj(9, zlib.DEFLATED, -15)
    return packer.compress(flat[1::2] + flat[::2] + bytes(kinds)) + packer.flush()


def number(mask):
    return int.from_bytes(mask, "little")


def kinds_of(heights, land, lakes, urban, top, per_degree):
    """The kinds of a band of rows and, for each sample, 1 when its height counts: on land. Under a lake the data
    may hold the bed, which is not what the radar sees."""
    size = len(heights)
    masks = [bytearray(size) for _ in range(3)]
    for mask, what in zip(masks, (land, lakes, urban)):
        north = 90 - top / per_degree
        shapes.fill(mask, shapes.within(what, north, north - size / (360 * per_degree * per_degree)), 1, top,
                    per_degree)
    ground = number(masks[0]) | number(bytes(map(operator.gt, heights, itertools.repeat(ISLAND))))
    water, town = number(masks[1]), number(masks[2])
    kinds = (ground + (ground & town)) & ~(water * 255)
    return kinds.to_bytes(size, "little"), (ground & ~(water * 255)).to_bytes(size, "little")


def build(rows, out, per_degree, side, land, lakes, urban, told=None):
    """Writes the tiles and index.json into `out`. `rows` are those of the whole world from the north, in metres."""
    out.mkdir(parents=True, exist_ok=True)
    wide, long = 360 * per_degree, side * per_degree
    there = ["0"] * (180 // side * (360 // side))
    rows = iter(rows)
    for band in range(180 // side):
        heights = array.array("f", itertools.chain.from_iterable(itertools.islice(rows, long)))
        kinds, counts = kinds_of(heights, land, lakes, urban, band * long, per_degree)
        steps = array.array("h", map(operator.mul, map(round, map((1 / STEP).__mul__, heights)), counts))
        lat = 90 - (band + 1) * side
        for column in range(360 // side):
            starts = range(column * long, long * wide, wide)
            part = array.array("h", itertools.chain.from_iterable(steps[at:at + long] for at in starts))
            what = b"".join(kinds[at:at + long] for at in starts)
            if not any(what) and not any(part):
                continue
            (out / (name(lat, column * side - 180) + ".bin")).write_bytes(pack(part, what, long))
            there[(lat + 90) // side * (360 // side) + column] = "1"
        if told:
            told("%d of %d bands" % (band + 1, 180 // side))
    index = {"step": STEP, "side": side, "samples": long, "tiles": "".join(there)}
    (out / "index.json").write_text(json.dumps(index), encoding="utf-8", newline="\n")
