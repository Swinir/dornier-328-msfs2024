"""The paint kit's layered picture files, read back as an image editor reads them."""
import pathlib
import random
import struct
import sys
import tempfile
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "tools"))
from model import psd  # noqa: E402


def unpacked(data):
    """One row of PackBits."""
    out, at = bytearray(), 0
    while at < len(data):
        head = data[at]
        if head < 128:
            out += data[at + 1:at + 2 + head]
            at += 2 + head
        else:
            out += data[at + 1:at + 2] * (257 - head)
            at += 2
    return bytes(out)


class Reader:
    def __init__(self, data):
        self.data, self.at = data, 0

    def take(self, count):
        self.at += count
        return self.data[self.at - count:self.at]

    def read(self, form):
        return struct.unpack(">" + form, self.take(struct.calcsize(">" + form)))

    def rows(self, lengths, width):
        rows = [unpacked(self.take(length)) for length in lengths]
        assert all(len(row) == width for row in rows)
        return b"".join(rows)


def read(data):
    """(width, height, [(name, hidden, planes)], merged planes)"""
    file = Reader(data)
    assert file.take(4) == b"8BPS" and file.read("H6xH") == (1, 3)
    height, width, depth, mode = file.read("IIHH")
    assert (depth, mode) == (8, 3)
    assert file.read("II") == (0, 0)                      # no colour table, no resources
    outer = file.read("I")[0]
    end = file.at + outer
    inner = file.read("I")[0]
    assert inner % 2 == 0
    layers = []
    for _ in range(file.read("h")[0]):
        assert file.read("4i") == (0, 0, height, width)
        channels = [file.read("hI") for _ in range(file.read("H")[0])]
        assert file.take(8) == b"8BIMnorm"
        opacity, _clip, flags, _ = file.read("4B")
        extra = file.read("I")[0]
        stop = file.at + extra
        assert file.read("II") == (0, 0)
        name = file.take(file.read("B")[0]).decode("ascii")
        file.at = stop
        assert opacity == 255
        layers.append((name, bool(flags & 2), channels))
    found = []
    for name, hidden, channels in layers:
        planes = {}
        for number, length in channels:
            start = file.at
            assert file.read("H")[0] == 1                 # PackBits
            planes[number] = file.rows(file.read("%dH" % height), width)
            assert file.at - start == length
        found.append((name, hidden, [planes[0], planes[1], planes[2], planes[-1]]))
    file.at = end
    assert file.read("H")[0] == 1
    lengths = file.read("%dH" % (height * 3))
    merged = [file.rows(lengths[i * height:(i + 1) * height], width) for i in range(3)]
    assert file.at == len(data)
    return width, height, found, merged


class PsdTest(unittest.TestCase):
    def test_layers_and_the_merged_picture_come_back_as_they_went_in(self):
        dice = random.Random(1)
        width, height = 500, 7
        noise = bytes(dice.randrange(256) for _ in range(width * height))
        runs = (b"\x07" * 300 + b"ab" + b"\x00" * 129 + b"z" * 3 + bytes(66)) * height
        flat = bytes([200]) * (width * height)
        layers = [("paint here", False, [flat, runs, noise, flat]), ("faces", True, [noise, noise, flat, runs])]
        with tempfile.TemporaryDirectory() as folder:
            path = pathlib.Path(folder) / "sheet.psd"
            psd.write(path, width, height, layers, [runs, flat, noise])
            data = path.read_bytes()
        self.assertEqual(read(data), (width, height, layers, [runs, flat, noise]))

    def test_plain_rows_are_small(self):
        row = bytes(8192)
        self.assertLessEqual(len(psd.packed(row)), 128)
        self.assertEqual(unpacked(psd.packed(row)), row)

    def test_a_channel_may_come_as_rows(self):
        """An image library hands over its rows as a two-dimensional buffer."""
        rows = memoryview(bytes(range(16))).cast("B", (4, 4))
        with tempfile.TemporaryDirectory() as folder:
            path = pathlib.Path(folder) / "x.psd"
            psd.write(path, 4, 4, [("a", False, [rows] * 4)], [rows] * 3)
            self.assertEqual(read(path.read_bytes())[3], [bytes(range(16))] * 3)

    def test_a_layer_of_the_wrong_size_is_refused(self):
        with tempfile.TemporaryDirectory() as folder, self.assertRaises(ValueError):
            psd.write(pathlib.Path(folder) / "x.psd", 4, 4, [("a", False, [bytes(15)] * 4)], [bytes(16)] * 3)


if __name__ == "__main__":
    unittest.main()
