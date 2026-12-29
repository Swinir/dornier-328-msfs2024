"""Turns arrays into the picture files the sim reads: names, channels, side files, always the same bytes.

A picture is an array of rows from the top, with numbers from 0 to 1. Colours are linear, as in materials.py, and
are written as sRGB. Normal maps are made from heights in metres and written the DirectX way: green points down.
"""
import pathlib
import struct
import sys
import zlib

import numpy as np

ROOT = pathlib.Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "tools"))
from model.png import SIGNATURE, chunk  # noqa: E402

FOLDER = ROOT / ".local/parts/export/aircraft/common/texture"    # where build_aircraft.py puts its files too
# the end of a file's name -> the slot of the material it fills, and whether its fourth channel counts
SLOTS = {"ALBD": "MTL_BITMAP_DECAL0", "COMP": "MTL_BITMAP_METAL_ROUGH_AO", "NORM": "MTL_BITMAP_NORMAL",
         "EMIS": "MTL_BITMAP_EMISSIVE", "AO": "MTL_BITMAP_OCCLUSION",
         "MASK": "MTL_BITMAP_METAL_ROUGH_AO", "SCRA": "MTL_BITMAP_SCRATCHESNORMAL"}
BAND = 256         # rows that are packed at a time
folder = FOLDER    # where to write: make.py --out changes it


def to_srgb(colour):
    """Linear light as the numbers a picture file holds."""
    colour = np.clip(colour, 0, 1)
    return np.where(colour <= 0.0031308, colour * 12.92, 1.055 * np.maximum(colour, 1e-9) ** (1 / 2.4) - 0.055)


def bytes_of(picture):
    return np.rint(np.clip(picture, 0, 1) * 255).astype(np.uint8)


def png(pixels):
    """The bytes of a PNG file. Each row is written as its difference to the pixel on its left or above, whichever
    packs better, so that quiet pictures stay small."""
    pixels = pixels[..., None] if pixels.ndim == 2 else pixels
    high, wide, channels = pixels.shape
    packer, packed = zlib.compressobj(7), []
    for top in range(0, high, BAND):
        band = pixels[top:top + BAND]
        left, above = np.zeros_like(band), np.zeros_like(band)
        left[:, 1:] = band[:, :-1]
        above[1:] = band[:-1]
        if top:
            above[0] = pixels[top - 1]
        ways = [band, band - left, band - above]
        cost = np.stack([np.minimum(way, 0 - way).sum((1, 2), dtype=np.int64) for way in ways])
        best = cost.argmin(0).astype(np.uint8)
        rows = np.empty((len(band), 1 + wide * channels), np.uint8)
        rows[:, 0] = best
        for number, way in enumerate(ways):
            rows[best == number, 1:] = way.reshape(len(band), -1)[best == number]
        packed.append(packer.compress(rows.tobytes()))
    packed.append(packer.flush())
    kind = {1: 0, 3: 2, 4: 6}[channels]
    head = struct.pack(">IIBBBBB", wide, high, 8, kind, 0, 0, 0)
    return SIGNATURE + chunk(b"IHDR", head) + chunk(b"IDAT", b"".join(packed)) + chunk(b"IEND", b"")


def write(material, end, pixels):
    """Writes DO328_<material>_<end>.PNG and its side file. Gives the picture's path."""
    if pixels.shape[0] % 4 or pixels.shape[1] % 4:
        raise ValueError("%s_%s: the sides of a texture must be multiples of 4" % (material, end))
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / ("DO328_%s_%s.PNG" % (material, end))
    path.write_bytes(png(pixels))
    alpha = "" if pixels.ndim == 3 and pixels.shape[2] == 4 else "<ForceNoAlpha>true</ForceNoAlpha>"
    side = "<BitmapConfiguration><BitmapSlot>%s</BitmapSlot>%s</BitmapConfiguration>\n" % (SLOTS[end], alpha)
    path.with_name(path.name + ".xml").write_bytes(side.encode())
    return path


def colour(material, rgb, alpha=None):
    """The colour picture, with opacity as fourth channel where given."""
    pixels = bytes_of(to_srgb(rgb))
    return write(material, "ALBD", pixels if alpha is None else np.dstack([pixels, bytes_of(alpha)]))


def comp(material, occlusion, rough, metal):
    """Occlusion, roughness and metal in one picture; each an array or one number."""
    shape = next(np.shape(one) for one in (rough, occlusion, metal) if np.ndim(one))
    layers = [np.broadcast_to(one, shape) for one in (occlusion, rough, metal)]
    return write(material, "COMP", bytes_of(np.dstack(layers)))


def slopes(height, pixel, joined=(True, True)):
    """How steep heights in metres are, across and up. `pixel` is a pixel's size in metres, or (across, up).
    `joined` says whether the picture repeats across and down."""
    wide, high = (pixel, pixel) if np.isscalar(pixel) else pixel
    across = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) / (2 * wide)
    up = (np.roll(height, 1, 0) - np.roll(height, -1, 0)) / (2 * high)
    if not joined[0]:
        across[:, [0, -1]] = 0
    if not joined[1]:
        up[[0, -1]] = 0
    return across, up


def normal(material, across, up):
    """The normal map of a surface with these slopes."""
    long = 1 / np.sqrt(1 + across ** 2 + up ** 2)
    return write(material, "NORM", bytes_of(np.dstack([0.5 - across * long / 2, 0.5 + up * long / 2, 0.5 + long / 2])))


def surface(material, rgb, rough, metal=0.0, height=None, occlusion=1.0, pixel=None, alpha=None,
            maps=("ALBD", "COMP", "NORM")):
    """The pictures of one material at once, those in `maps`. `pixel` is as in slopes()."""
    made = [colour(material, rgb, alpha)] if "ALBD" in maps else []
    if "COMP" in maps:
        made.append(comp(material, occlusion, rough, metal))
    if "NORM" in maps:
        made.append(normal(material, *slopes(height, pixel)))
    return made


def light(material, rgb):
    """The picture of what shines by itself."""
    return write(material, "EMIS", bytes_of(to_srgb(rgb)))
