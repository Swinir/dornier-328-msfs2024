"""The PNG writer (tools/model/png.py): what it writes is a valid PNG that reads back the same, and a canvas
draws rectangles and patterns where they are asked for."""
import pathlib
import struct
import sys
import unittest
import zlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from model import png  # noqa: E402


def chunks(data):
    """The chunks of a PNG file as (name, content), each checked against its checksum."""
    found, at = [], 8
    while at < len(data):
        (length,) = struct.unpack_from(">I", data, at)
        name, content = data[at + 4:at + 8], data[at + 8:at + 8 + length]
        (crc,) = struct.unpack_from(">I", data, at + 8 + length)
        assert crc == zlib.crc32(name + content), "bad checksum in %r" % name
        found.append((name, content))
        at += 12 + length
    return found


class File(unittest.TestCase):
    def setUp(self):
        self.canvas = png.Canvas(8, 4, (255, 255, 255))
        self.canvas.rect(1, 1, 3, 2, (200, 0, 0))
        self.data = self.canvas.png()

    def test_it_is_a_png_of_the_right_size_and_kind(self):
        self.assertEqual(self.data[:8], b"\x89PNG\r\n\x1a\n")
        parts = chunks(self.data)
        self.assertEqual([name for name, _ in parts], [b"IHDR", b"IDAT", b"IEND"])
        self.assertEqual(struct.unpack(">IIBBBBB", parts[0][1]), (8, 4, 8, 2, 0, 0, 0), "8 x 4, 8 bits, RGB")
        raw = zlib.decompress(parts[1][1])
        self.assertEqual(len(raw), 4 * (1 + 8 * 3), "each row starts with its filter byte")
        self.assertEqual(raw[25 + 1 + 3:25 + 1 + 6], bytes((200, 0, 0)))

    def test_grey_pictures_have_one_number_per_pixel(self):
        grey = png.Canvas(4, 4, (128,))
        self.assertEqual(struct.unpack(">IIBBBBB", chunks(grey.png())[0][1])[3], 0)
        self.assertEqual(png.read(grey.png()), (4, 4, 1, bytes([128]) * 16))

    def test_it_reads_back_the_same(self):
        width, height, channels, pixels = png.read(self.data)
        self.assertEqual((width, height, channels), (8, 4, 3))
        self.assertEqual(pixels, bytes(self.canvas.pixels))

    def test_the_same_picture_is_the_same_whatever_the_compression(self):
        raw = b"".join(b"\0" + bytes(self.canvas.pixels[row * 24:row * 24 + 24]) for row in range(4))
        loose = bytearray(self.data[:8])
        for name, content in chunks(self.data):
            content = zlib.compress(raw, 0) if name == b"IDAT" else content
            loose += struct.pack(">I", len(content)) + name + content + struct.pack(">I", zlib.crc32(name + content))
        self.assertNotEqual(bytes(loose), self.data)
        self.assertTrue(png.same_picture(bytes(loose), self.data))
        other = png.Canvas(8, 4, (255, 255, 255))
        self.assertFalse(png.same_picture(other.png(), self.data))
        self.assertFalse(png.same_picture(b"not a png", self.data))


class Drawing(unittest.TestCase):
    def test_a_rectangle_covers_its_pixels_and_no_other(self):
        canvas = png.Canvas(8, 4, (0, 0, 0))
        canvas.rect(6, 3, 20, 20, (1, 2, 3))
        self.assertEqual(canvas.at(6, 3), (1, 2, 3))
        self.assertEqual(canvas.at(7, 3), (1, 2, 3))
        self.assertEqual(canvas.at(5, 3), (0, 0, 0))
        self.assertEqual(canvas.at(6, 2), (0, 0, 0))

    def test_a_pattern_is_drawn_enlarged_from_its_top_left(self):
        canvas = png.Canvas(8, 8, (0,))
        canvas.pattern(["#.", "##"], 2, 1, 3, (9,))
        self.assertEqual(canvas.at(2, 1), (9,))
        self.assertEqual(canvas.at(4, 3), (9,))
        self.assertEqual(canvas.at(5, 1), (0,), "the top right of the pattern is empty")
        self.assertEqual(canvas.at(7, 6), (9,))
        self.assertEqual(canvas.at(1, 1), (0,))


if __name__ == "__main__":
    unittest.main()
