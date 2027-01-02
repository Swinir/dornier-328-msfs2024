"""The DECAL_RIVETS sheet: the rows of decals.ROWS, each drawn at its true size.

A row's pattern is a function of places in metres: x runs along the strip and y across it, 0 in the middle, upwards on
the sheet. Each gives the height and `cover`, how far the relief replaces that of the skin (the colour's fourth
channel). `dark` is the dirt that sits in gaps, `metal` what is not painted.
In the sim DECAL_RIVETS gives relief only, so that rivets and seams keep the colour of the paint they lie on.
DO328_DECAL_SEAMS_ALBD.PNG is for a second material on the same strips that darkens the gaps a little.
"""
import numpy as np

from blender.decals import RIVETS, ROWS, SHEET_ROWS
from blender.textures import heads, noise, pictures
from blender.textures.tile import mix

SIZE = 2048
FILLED = 0.96    # share of a row's height that a strip shows: see decals.strip
SHADOW, SHARE = (0.010, 0.010, 0.010), 0.40    # colour of the gaps in the second material, and how much of it shows
DIRT, PAINT, STEEL = (0.035, 0.032, 0.028), (0.60, 0.60, 0.60), (0.46, 0.46, 0.47)


def gap(y, wide, deep, soft):
    """A narrow joint: how deep it is at y, with edges rounded over `soft` metres."""
    return -deep * (1 - noise.step(np.abs(y), wide / 2 - soft / 2, wide / 2 + soft / 2))


def seam(x, y, random):
    """A butt joint: a gap of 1 mm whose edges the paint has rounded and half filled. In side views (005, 015) such a
    joint is a faint thin line or not seen at all; the depth is an estimate."""
    high = gap(y, 0.0013, 0.00035, 0.0009) + gap(y, 0.0030, 0.00003, 0.0016)
    return dict(height=high, cover=near(np.abs(y), 0.0026, 0.0016), dark=near(np.abs(y), 0.0004, 0.0007))


def seam_riveted(x, y, random):
    look = seam(x, y, random)
    for side in (-0.0125, 0.0125):
        heads.row(look, x, y - side, RIVETS, heads.flush, random, RIVETS / 2 if side > 0 else 0.0)
    return look


def lap(x, y, random):
    """A lap joint: the upper sheet ends 14 mm below the middle, with two staggered rows above its edge."""
    edge = y + 0.014
    # the step is the upper sheet's thickness, about 1 mm, softened by the paint: 0.7 mm is an estimate
    high = 0.0007 * noise.step(edge, -0.0006, 0.0006) + gap(edge + 0.0007, 0.0010, 0.00012, 0.0008)
    look = dict(height=high, cover=near(np.abs(edge), 0.0022, 0.0016), dark=near(np.abs(edge + 0.0007), 0.0002, 0.0008))
    heads.row(look, x, y + 0.004, RIVETS, heads.flush, random)
    heads.row(look, x, y - 0.012, RIVETS, heads.flush, random, RIVETS / 2)
    return look


def sealant(x, y, random):
    """A bead of sealant smoothed with a finger: slightly uneven edges, small sags, dust on its flanks. More uneven
    made the long joint along the gear fairing look wavy (#164): how uneven is an estimate."""
    way = 2 * np.pi * x / ROWS["sealant"][2]
    wander = sum(np.sin(way * turns + random.random() * 7) / turns ** 0.5 for turns in (2, 5, 9, 17)) * 0.00008
    half = 0.0033 + sum(np.sin(way * turns + random.random() * 7) for turns in (3, 7, 13)) * 0.00008
    far = np.abs(y - wander) / half
    high = 0.0009 * np.sqrt(np.clip(1 - far ** 2.6, 0, 1)) * (1 + 0.05 * np.sin(way * 23))
    inside = near(far, 0.96, 0.10)
    return dict(height=high, cover=near(far, 1.12, 0.25), dark=0.55 * near(np.abs(far - 1.02), 0.02, 0.14),
                tint=((0.36, 0.36, 0.34), inside), rough=0.55)


def hinge(x, y, random):
    """A piano hinge: knuckles of 20 mm that belong to the two leaves in turn, with the pin's ends between them."""
    part = np.abs((x / 0.020) % 1 - 0.5) * 0.020
    barrel = np.sqrt(np.clip(1 - (y / 0.0042) ** 2, 0, 1)) * 0.0036
    knuckle = 1 - noise.step(part, 0.0093, 0.0099)
    leaf = near(np.abs(y), 0.0078, 0.0010)
    return dict(height=np.maximum(barrel * (0.35 + 0.65 * knuckle), 0.0007 * leaf),
                cover=near(np.abs(y), 0.0086, 0.0010),
                dark=0.7 * (1 - knuckle) * near(np.abs(y), 0.0040, 0.0010)
                + 0.6 * near(np.abs(np.abs(y) - 0.0045), 0.0, 0.0009),
                metal=near(np.abs(y), 0.0078, 0.0006))


def weld(x, y, random):
    """A weld bead with its scale of ripples."""
    way = 2 * np.pi * x / ROWS["weld"][2]
    half = 0.0027 * (1 + 0.05 * np.sin(way * 7 + 1) + 0.04 * np.sin(way * 12))
    bow = np.clip(1 - (y / half) ** 2, 0, 1)
    ripple = 0.5 + 0.5 * np.cos(way * 100 + 2.6 * (y / half) ** 2 + 0.6 * np.sin(way * 9))
    return dict(height=0.0010 * bow ** 0.6 + 0.00011 * ripple * bow, cover=near(np.abs(y) / half, 1.05, 0.2),
                dark=0.4 * near(np.abs(np.abs(y) / half - 1.05), 0.0, 0.22), metal=near(np.abs(y) / half, 1.0, 0.1))


def near(far, reach, soft):
    """1 up to `reach`, 0 from `soft` further on."""
    return 1 - noise.step(far, reach, reach + soft)


def heads_only(kind, pitch, *offsets):
    """A pattern of fasteners alone: rows at the offsets (across, along)."""
    def pattern(x, y, random):
        look = dict(height=np.zeros_like(x), cover=np.zeros_like(x), dark=np.zeros_like(x))
        for across, shift in offsets:
            heads.row(look, x, y - across, pitch, kind, random, shift)
        return look
    return pattern


PATTERNS = {
    "flush": heads_only(heads.flush, RIVETS, (0, 0)),
    "flush double": heads_only(heads.flush, RIVETS, (-0.0135, 0), (0.0135, RIVETS / 2)),   # 27 mm: photo 7751434
    "dome": heads_only(heads.dome, 0.020, (0, 0)),
    "screws": heads_only(heads.screw, 0.040, (0, 0)),
    "fasteners": heads_only(heads.quarter_turn, 0.100, (0, 0)),
    "seam": seam, "seam riveted": seam_riveted, "lap": lap, "sealant": sealant, "hinge": hinge, "weld": weld,
    "bolts": heads_only(heads.bolt, 0.160, (0, 0)),
}


def sheet():
    """All rows drawn: colour, opacity, how dark the gaps are, occlusion with roughness and metal, slopes."""
    high = SIZE // SHEET_ROWS
    rgb, alpha = np.empty((SIZE, SIZE, 3), np.float32), np.zeros((SIZE, SIZE), np.float32)
    rgb[:] = PAINT
    comp = np.dstack([alpha + 1, alpha + 0.35, alpha])
    gaps, across, up = alpha.copy(), alpha.copy(), alpha.copy()
    for name, (number, width, repeat) in ROWS.items():
        x = (np.arange(SIZE) + 0.5) / SIZE * repeat
        y = (0.5 - (np.arange(high) + 0.5) / high) * width / FILLED
        look = PATTERNS[name](*np.meshgrid(x, y), noise.dice("rivets", name))
        place = slice(SIZE - (number + 1) * high, SIZE - number * high)
        steep = pictures.slopes(look["height"], (repeat / SIZE, width / FILLED / high), (True, False))
        across[place], up[place] = steep
        dark, metal = np.clip(look["dark"], 0, 1), look.get("metal", 0 * x)
        alpha[place] = look["cover"]
        painted = mix(np.broadcast_to(np.float32(PAINT), (high, SIZE, 3)), STEEL, metal)
        tint, where = look.get("tint", (PAINT, 0 * dark))
        rgb[place] = mix(mix(painted, tint, where), DIRT, dark)
        comp[place, :, 0] = 1 - 0.75 * dark
        comp[place, :, 1] = look.get("rough", 0.35) + 0.06 * metal + 0.45 * dark
        comp[place, :, 2] = metal * (1 - dark)
        gaps[place] = dark
    return rgb, alpha, gaps, np.moveaxis(comp, 2, 0), (across, up)


def make(name):
    """Writes the sheet's pictures."""
    rgb, alpha, _, comp, steep = sheet()
    return [pictures.colour(name, rgb, alpha), pictures.comp(name, *comp), pictures.normal(name, *steep)]


def seams(name):
    """Writes the colour for the second material: one dark tone everywhere, seen only in the gaps."""
    _, _, gaps, _, _ = sheet()
    return [pictures.colour(name, np.broadcast_to(np.float32(SHADOW), (SIZE, SIZE, 3)), SHARE * gaps)]
