"""Writes PNG pictures with the standard library: a canvas to draw on, and the file's bytes.

8 bits per number, grey (one number per pixel) or RGB (three). Row 0 is the top of the picture.
"""
import struct
import zlib

SIGNATURE = b"\x89PNG\r\n\x1a\n"


def chunk(name, content):
    return struct.pack(">I", len(content)) + name + content + struct.pack(">I", zlib.crc32(name + content))


class Canvas:
    """A picture in memory, filled with one colour. A colour is one number (grey) or three (red, green, blue)."""

    def __init__(self, width, height, colour):
        self.width, self.height, self.channels = width, height, len(colour)
        self.pixels = bytearray(bytes(colour) * (width * height))

    def at(self, x, y):
        start = (y * self.width + x) * self.channels
        return tuple(self.pixels[start:start + self.channels])

    def rect(self, left, top, right, bottom, colour):
        """Fills the pixels from (left, top) up to, not including, (right, bottom); what is outside is left out."""
        left, right = max(0, left), min(self.width, right)
        for y in range(max(0, top), min(self.height, bottom)):
            start = (y * self.width + left) * self.channels
            self.pixels[start:start + (right - left) * self.channels] = bytes(colour) * max(0, right - left)

    def pattern(self, rows, left, top, size, colour):
        """Draws a pattern given as rows of text, each # a square of `size` pixels, from its top left."""
        for y, row in enumerate(rows):
            for x, mark in enumerate(row):
                if mark == "#":
                    self.rect(left + x * size, top + y * size, left + (x + 1) * size, top + (y + 1) * size, colour)

    def png(self):
        """The picture as the bytes of a PNG file."""
        row = self.width * self.channels
        raw = b"".join(b"\0" + bytes(self.pixels[at:at + row]) for at in range(0, len(self.pixels), row))
        header = struct.pack(">IIBBBBB", self.width, self.height, 8, 0 if self.channels == 1 else 2, 0, 0, 0)
        return SIGNATURE + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")


def read(data):
    """A PNG written by Canvas.png() as (width, height, numbers per pixel, the pixels)."""
    if data[:8] != SIGNATURE:
        raise ValueError("not a PNG file")
    at, packed, header = 8, b"", None
    while at < len(data):
        (length,) = struct.unpack_from(">I", data, at)
        name, content = data[at + 4:at + 8], data[at + 8:at + 8 + length]
        header = struct.unpack(">IIBBBBB", content) if name == b"IHDR" else header
        packed += content if name == b"IDAT" else b""
        at += 12 + length
    width, height, bits, kind = header[:4]
    channels = {0: 1, 2: 3}.get(kind)
    raw = zlib.decompress(packed)
    row = 1 + width * (channels or 0)
    if bits != 8 or channels is None or len(raw) != row * height or any(raw[at] for at in range(0, len(raw), row)):
        raise ValueError("not a PNG of the kind this module writes")
    return width, height, channels, b"".join(raw[at + 1:at + row] for at in range(0, len(raw), row))


def same_picture(one, other):
    """Whether two PNG files show the same pixels. Their bytes may differ: zlib versions compress differently."""
    try:
        return read(one) == read(other)
    except (ValueError, struct.error, zlib.error, TypeError):
        return False
