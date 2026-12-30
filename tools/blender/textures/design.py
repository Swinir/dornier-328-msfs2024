"""The paint schemes before any wear, by name in SCHEMES.

blank   white all over, as an aircraft without an owner: what others paint on
house   white, with a petrol field that starts as a blade under the nose, swallows the gear fairing and climbs the
        rear body into the fin, followed by a thin copper line. Our own design, nobody's name or logo.

A colour is a function of the place on the aircraft, so body, fin and rudder match without a seam.
"""
import numpy as np

from blender.nacelle import shape
from blender.propeller import build as propeller
from blender.textures import noise
from blender.textures.tile import mix

WHITE = (0.800, 0.805, 0.800)
PETROL = (0.0075, 0.066, 0.090)
COPPER = (0.440, 0.165, 0.052)
# the field's upper edge: metres behind the nose, height. Over the wheels it stays above
# the gear fairing, whose shoulder is stretched on the sheet
EDGE = ((-0.5, -1.62), (0.15, -1.23), (0.5, -1.115), (1.2, -1.045), (2.5, -0.965), (4.0, -0.865), (6.0, -0.735),
        (8.0, -0.610), (10.0, -0.500), (12.0, -0.395), (13.5, -0.240), (15.0, 0.150), (16.2, 0.590), (17.3, 1.170),
        (18.3, 1.930), (19.2, 2.870), (20.0, 3.920), (20.8, 5.200), (21.6, 6.700))
ENGINE = ((5.4, 0.42), (6.2, 0.33), (7.0, 0.27), (8.0, 0.25), (9.0, 0.30), (10.0, 0.42))    # the same on the nacelles


def spline(knots, at):
    """A smooth curve through the knots and how steep it is, at many places at once."""
    x, y = np.array(knots).T
    slope = np.gradient(y, x)
    i = np.clip(np.searchsorted(x, at) - 1, 0, len(x) - 2)
    wide = x[i + 1] - x[i]
    t = (at - x[i]) / wide
    a, b, c, d = y[i], slope[i] * wide, y[i + 1], slope[i + 1] * wide
    height = a + t * (b + t * (3 * (c - a) - 2 * b - d + t * (2 * (a - c) + b + d)))
    steep = (b + t * (2 * (3 * (c - a) - 2 * b - d) + 3 * t * (2 * (a - c) + b + d))) / wide
    return height.astype(np.float32), steep.astype(np.float32)


def below(atlas, knots):
    """Metres below the curve, measured square to it."""
    height, steep = spline(knots, atlas.back)
    return (height - atlas.up) / np.sqrt(1 + steep ** 2)


def field(rgb, deep, line, gap):
    """Paints petrol where `deep` is above 0 and a copper line of this width a little outside it. The edges are as
    soft as one pixel is wide there, which is more where the sheet is stretched."""
    steps = [np.abs(np.roll(deep, 1, axis) - deep) for axis in (0, 1)]
    soft = np.clip(0.7 * np.maximum(*steps), 0.0015, 0.05)
    rgb = mix(rgb, PETROL, noise.step(deep, -soft, soft))
    outside = -deep - gap
    return mix(rgb, COPPER, noise.step(outside, -soft, soft) * (1 - noise.step(outside - line, -soft, soft)))


def blank(atlas):
    """White everywhere."""
    rgb = np.empty((*atlas.up.shape, 3), np.float32)
    rgb[:] = WHITE
    return rgb


def house(atlas):
    """The house livery's clean colours."""
    rgb = blank(atlas)
    aside = np.abs(atlas.side)
    line = 0.018 + 0.050 * noise.step(atlas.back, 6.0, 18.5)    # the copper line grows towards the tail
    tip = aside - 9.62 - 0.19 * (9.0 - atlas.back)              # the wing tips, cut on a slant
    swept = field(rgb, below(atlas, EDGE), line, line * 0.8)
    engine = field(rgb, below(atlas, ENGINE), 0.020, 0.016)
    ring = atlas.back + propeller.middle(1)[1] < shape.RINGS[0]    # the front ring stays white: photo 8634859
    engine = np.where(ring[..., None], rgb, engine)
    tips = field(rgb, tip, 0.045, 0.035)
    for start, painted in ((("BODY", "TAIL_FIN", "TAIL_RUDDER"), swept), (("NACELLE",), engine), (("WING",), tips)):
        rgb = np.where(atlas.belongs(lambda name, start=start: name.startswith(start))[..., None], painted, rgb)
    rgb[atlas.belongs(lambda name: name.startswith("GEAR"))] = PETROL    # the wheel doors lie wholly in the field
    return rgb


SCHEMES = {"blank": blank, "house": house}
