"""Reads the rows of the one kind of GeoTIFF that NOAA writes ETOPO in: classic, little-endian, in tiles of 32-bit
floats, deflated, with the floating point predictor (3). Several processes unpack it side by side."""
import array
import collections
import itertools
import multiprocessing
import os
import struct
import zlib

WIDE, HIGH, TILE_WIDE, TILE_HIGH, PLACES, SIZES = 256, 257, 322, 323, 324, 325
BYTE = (255).__and__


def tags(path):
    """The directory's entries that are needed, each a tuple of its values."""
    with path.open("rb") as file:
        if file.read(4) != b"II*\0":
            raise ValueError("%s is no classic little-endian TIFF" % path)
        file.seek(struct.unpack("<I", file.read(4))[0])
        entries = [struct.unpack("<HHI4s", file.read(12)) for _ in range(struct.unpack("<H", file.read(2))[0])]
        found = {}
        for tag, kind, count, value in entries:
            if tag not in (WIDE, HIGH, TILE_WIDE, TILE_HIGH, PLACES, SIZES):
                continue
            size, letter = (2, "H") if kind == 3 else (4, "I")
            if count * size > 4:
                file.seek(struct.unpack("<I", value)[0])
                value = file.read(count * size)
            found[tag] = struct.unpack("<%d%s" % (count, letter), value[:count * size])
    return found


def unpredict(block, across, down):
    """The floats of one tile, as their bytes. Each row was cut into four strings of bytes, the most significant bytes
    of all samples first, and then each byte written as its step from the byte before it."""
    out, long = bytearray(len(block)), across * 4
    for row in range(down):
        planes = bytes(map(BYTE, itertools.accumulate(block[row * long:(row + 1) * long])))
        for byte in range(4):
            out[row * long + byte:(row + 1) * long:4] = planes[(3 - byte) * across:(4 - byte) * across]
    return out


def band(given):
    """The rows of one row of tiles."""
    path, places, sizes, wide, across, down = given
    out = [bytearray(wide * 4) for _ in range(down)]
    with path.open("rb") as file:
        for column, (place, size) in enumerate(zip(places, sizes)):
            file.seek(place)
            floats = unpredict(zlib.decompress(file.read(size)), across, down)
            left, used = column * across * 4, min(across, wide - column * across) * 4
            for row in range(down):
                out[row][left:left + used] = floats[row * across * 4:row * across * 4 + used]
    return out


def in_order(pool, jobs, ahead):
    """The bands of the jobs in their order, no more than `ahead` unpacked before they are taken: they are large."""
    waiting = collections.deque()
    for job in jobs:
        waiting.append(pool.apply_async(band, (job,)))
        if len(waiting) >= ahead:
            yield waiting.popleft().get()
    while waiting:
        yield waiting.popleft().get()


def rows(path, processes=None):
    """The picture's rows from the top, each an array of floats."""
    found = tags(path)
    wide, high, across, down = (found[tag][0] for tag in (WIDE, HIGH, TILE_WIDE, TILE_HIGH))
    columns = -(-wide // across)
    jobs = [(path, found[PLACES][at:at + columns], found[SIZES][at:at + columns], wide, across, down)
            for at in range(0, len(found[PLACES]), columns)]
    left, processes = high, processes or os.cpu_count() or 1
    with multiprocessing.Pool(processes) as pool:
        for done in in_order(pool, jobs, processes + 1):
            for row in done[:left]:
                yield array.array("f", bytes(row))
            left -= min(left, down)
