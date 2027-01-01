"""Writes layered pictures as PSD files, which GIMP, Photopea and Photoshop open: 8 bits a channel, RGB, every layer
as large as the picture, each row packed with PackBits. Layout: Adobe's Photoshop File Formats Specification."""
import re
import struct

RUN = re.compile(rb"(.)\1{2,}", re.DOTALL)    # three alike or more are worth a run
MOST = 128                                    # bytes that one PackBits head stands for


def packed(row):
    """One row, PackBits."""
    out, done = bytearray(), 0

    def as_they_are(upto):
        for at in range(done, upto, MOST):
            piece = row[at:min(at + MOST, upto)]
            out.append(len(piece) - 1)
            out.extend(piece)

    for found in RUN.finditer(row):
        start, end = found.span()
        as_they_are(start)
        for at in range(start, end, MOST):
            count = min(MOST, end - at)
            out.extend(bytes((257 - count,)) + found.group(1) if count > 1 else b"\x00" + found.group(1))
        done = end
    as_they_are(len(row))
    return bytes(out)


def _rows(plane, width, height, known):
    """The packed rows of one channel. `known` holds the rows packed before: most are alike."""
    view, rows = memoryview(plane).cast("B"), []
    if len(view) != width * height:
        raise ValueError("a channel of %d bytes for a picture of %d by %d" % (len(view), width, height))
    for at in range(0, width * height, width):
        row = view[at:at + width].tobytes()
        found = known.get(row)
        if found is None:
            found = known[row] = packed(row)
        rows.append(found)
    return rows


def _lengths(rows):
    return struct.pack(">%dH" % len(rows), *map(len, rows))


def write(path, width, height, layers, merged):
    """`layers`, bottom first: (name, hidden, [red, green, blue, opacity]), each channel width * height bytes with the
    top row first. `merged`: red, green and blue of the picture as the shown layers give it."""
    known, records, pixels = {}, [], []
    for name, hidden, planes in layers:
        channels = []
        for plane in planes:
            rows = _rows(plane, width, height, known)
            channels.append(b"".join([struct.pack(">H", 1), _lengths(rows)] + rows))
        label = name.encode("ascii")
        label = bytes((len(label),)) + label
        label += bytes(-len(label) % 4)
        extra = struct.pack(">II", 0, 0) + label
        records.append(struct.pack(">4iH", 0, 0, height, width, 4)
                       + b"".join(struct.pack(">hI", number, len(one)) for number, one in zip((0, 1, 2, -1), channels))
                       + b"8BIMnorm" + struct.pack(">4BI", 255, 0, 2 if hidden else 0, 0, len(extra)) + extra)
        pixels += channels
    info = struct.pack(">h", len(layers)) + b"".join(records + pixels)
    info += bytes(len(info) % 2)
    rows = [row for plane in merged for row in _rows(plane, width, height, known)]
    with open(path, "wb") as out:
        out.write(b"8BPS" + struct.pack(">H6xHIIHH", 1, 3, height, width, 8, 3))
        out.write(struct.pack(">II", 0, 0))
        out.write(struct.pack(">II", len(info) + 8, len(info)))
        out.write(info)
        out.write(struct.pack(">I", 0))                    # no mask over all layers
        out.write(struct.pack(">H", 1) + _lengths(rows))
        out.writelines(rows)
