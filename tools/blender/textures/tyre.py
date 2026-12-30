"""The strip round a tyre: u once round the wheel, v from the left bead (0) to the right one (1).

One strip serves main and nose wheels, so the raised lettering is neutral: no size, no maker. The letters stand
upright at the top of the wheel, seen from outside on both sides.
"""
import numpy as np

from blender.gear import main_leg, sizes
from blender.gear.tyre import half_profile
from blender.textures import letters, noise, pictures
from blender.textures.tile import Tile, mix, shade

ROUND, HIGH = 2048, 512
RUBBER, DUST = (0.021, 0.021, 0.022), (0.120, 0.112, 0.100)
WORDS = ("AIRCRAFT TYRE", "TUBELESS", "REINFORCED TREAD", "190 MPH", "INFLATE WITH DRY NITROGEN ONLY",
         "SERIAL 4071 2206")


def profile():
    """For each row of the strip: metres across from the tyre's middle, and the radius, on a main wheel."""
    half = np.array(half_profile(sizes.MAIN_TYRE, sizes.MAIN_RIM, main_leg.GROOVES, 0.0068, 0.0075))
    line = np.concatenate([half[:0:-1] * (-1, 1), half])
    run = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(line, axis=0).T))])
    v = 1 - (np.arange(HIGH) + 0.5) / HIGH
    return [np.interp(v, run / run[-1], line[:, i])[:, None].astype(np.float32) for i in (0, 1)] + [run[-1]]


def lettering(across, radius, long):
    """Raised words on both side walls, 16 mm high."""
    v = 1 - (np.arange(HIGH) + 0.5) / HIGH
    middle = (sizes.MAIN_TYRE["radius"] + sizes.MAIN_RIM["flange"]) / 2 - 0.004
    pieces = []
    for side, turn in ((-1, 0.0), (1, np.pi)):
        row = np.argmin(np.abs(radius[:, 0] - middle) + 9 * (np.sign(across[:, 0]) != side))
        for number, words in enumerate(WORDS):
            place = (number + 0.5) / len(WORDS) * ROUND
            pieces.append(dict(text=words, x=place, y=v[row] * HIGH, high=0.016 / long * HIGH, turn=turn, bold=0.8,
                               wide=ROUND / len(WORDS) * 0.80))
    return letters.draw(pieces, ROUND, HIGH)


def make(name):
    """Writes the strip's pictures."""
    across, radius, long = profile()
    turned, wide = 2 * np.pi * sizes.MAIN_TYRE["radius"], sizes.MAIN_TYRE["width"] / 2
    tile = Tile(name, HIGH, turned / 4)
    four = lambda field: np.tile(field, (1, 4))  # noqa: E731  the tile repeats four times round the wheel
    shape = (HIGH, ROUND)
    tread = 1 - noise.step(np.abs(across), wide * 0.80, wide * 0.93)
    groove = sum(1 - noise.step(np.abs(np.abs(across) - at), 0.0026, 0.0044) for at in main_leg.GROOVES)
    words = lettering(across, radius, long)
    grain = four(tile.cloud("grain", 150, 500, 0.3))
    around = noise.cloud(shape, (name, "around"), 6, 120, 0.7, (6, 0.5))
    blotch = noise.cloud(shape, (name, "blotch"), 3, 30, 1.4, (2, 1))
    scuff = noise.step(noise.cloud(shape, (name, "scuff"), 14, 200, 0.6, (3, 0.7)), 0.8, 2.6)
    cuts = four(tile.scratches("cuts", 700, 0.05, 0.3)) * tread
    ribs = np.cos(2 * np.pi * (radius - 0.170) / 0.0085) * np.exp(-((radius - 0.176) / 0.012) ** 2) * (1 - tread)
    flash = 1 - noise.step(np.abs(np.abs(across) - wide * 0.985), 0.0004, 0.0016)
    dirt = np.clip(0.30 * tread * (1 + 0.5 * around) + 0.34 * groove + 0.13 * (1 - tread) * (1 + blotch), 0, 0.8)
    rgb = shade(np.broadcast_to(np.float32(RUBBER), (*shape, 3)), (grain, 0.10))
    rgb = mix(rgb, DUST, dirt * 0.62)
    rgb = mix(rgb, (0.055, 0.053, 0.050), scuff * tread * 0.7 + cuts * 0.6 + words * 0.7)
    rough = 0.80 + 0.03 * grain + 0.10 * groove - 0.13 * scuff * tread - 0.10 * words + 0.05 * dirt
    height = four(tile.relief(tile.cloud("grain", 150, 500, 0.3), 0.05)) + 0.0009 * noise.soften(words, 0.6) + \
        0.0003 * ribs + 0.0006 * flash - 0.0002 * cuts + 0.00006 * around * tread
    shadow = 1 - 0.55 * groove - 0.12 * (1 - tread) * np.clip(ribs, -1, 0) ** 2
    pixel = (turned / ROUND, long / HIGH)
    return [pictures.colour(name, rgb), pictures.comp(name, np.broadcast_to(shadow, shape), rough, 0.0),
            pictures.normal(name, *pictures.slopes(height, pixel, (True, False)))]
