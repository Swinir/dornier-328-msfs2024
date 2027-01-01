"""Natural Earth's shapefiles, and their polygons laid over the samples."""
import math
import struct

POLYGON = 5


def polygons(source):
    """The polygons of a .shp: each a list of its rings, each ring a list of (longitude, latitude)."""
    data, at, found = source.read_bytes(), 100, []
    while at < len(data):
        length = struct.unpack_from(">i", data, at + 4)[0] * 2
        if struct.unpack_from("<i", data, at + 8)[0] == POLYGON:
            parts, count = struct.unpack_from("<2i", data, at + 44)
            starts = [*struct.unpack_from("<%di" % parts, data, at + 52), count]
            flat = struct.unpack_from("<%dd" % (2 * count), data, at + 52 + 4 * parts)
            found.append([list(zip(flat[2 * one:2 * end:2], flat[2 * one + 1:2 * end:2]))
                          for one, end in zip(starts, starts[1:])])
        at += 8 + length
    return found


def fill(mask, shapes, value, top, per_degree):
    """Writes `value` into every sample of `mask` whose middle lies inside a polygon, holes left out. The mask holds
    whole rows of the world, `per_degree` samples a degree, from row `top` counted from the north pole."""
    wide = 360 * per_degree
    rows = len(mask) // wide
    for rings in shapes:
        crossings = {}
        for ring in rings:
            for (x1, y1), (x2, y2) in zip(ring, ring[1:]):
                if y1 == y2:
                    continue
                low, high = (y1, y2) if y1 < y2 else (y2, y1)
                first = max(math.floor((90 - high) * per_degree - 0.5) + 1 - top, 0)
                last = min(math.floor((90 - low) * per_degree - 0.5) - top, rows - 1)
                slope = (x2 - x1) / (y2 - y1)
                for row in range(first, last + 1):
                    crossings.setdefault(row, []).append(x1 + (90 - (row + top + 0.5) / per_degree - y1) * slope)
        for row, found in crossings.items():
            found.sort()
            for west, east in zip(found[::2], found[1::2]):
                left = max(math.ceil((west + 180) * per_degree - 0.5), 0)
                right = min(math.ceil((east + 180) * per_degree - 0.5), wide)
                if right > left:
                    mask[row * wide + left:row * wide + right] = bytes([value]) * (right - left)


def within(shapes, north, south):
    """Those polygons that reach between two latitudes, by all their rings: the first need not be the outer one."""
    found = []
    for rings in shapes:
        latitudes = [y for ring in rings for _, y in ring]
        if min(latitudes) < north and max(latitudes) > south:
            found.append(rings)
    return found
