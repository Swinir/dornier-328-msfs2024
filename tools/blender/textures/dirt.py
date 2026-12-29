"""The DECAL_DIRT sheet: streaks, drips and soot to lay over a skin, 1 m by 1 m, repeating along u only.

ROWS gives each kind's lower and upper v. Dirt starts at the upper edge of its row and fades towards the lower one, so
a patch hangs with its top on the seam or drain it comes from and points where the air or the rain takes it.
"""
import numpy as np

from blender.textures import noise, pictures
from blender.textures.tile import mix

SIZE = 1024
ROWS = {"edge": (0.0, 0.5), "drips": (0.5, 0.75), "soot": (0.75, 1.0)}
DRIPS = 8           # of them side by side, each an eighth of a metre wide
SOOT, OIL, DUST = (0.012, 0.011, 0.010), (0.035, 0.022, 0.010), (0.075, 0.066, 0.052)


def edge(x, down, name):
    """Many thin streaks from a seam, longer and shorter."""
    shape = x.shape
    fine = noise.cloud(shape, (name, "fine"), 10, 260, 0.5, (1, 30))
    group = noise.cloud(shape, (name, "group"), 2, 16, 0.8, (1, 200))
    long = 0.45 + 0.20 * group + 0.10 * fine
    body = noise.step(fine + 0.7 * group, -0.4, 2.2)
    return body * np.clip(1 - down / np.maximum(long, 0.06), 0, 1) ** 1.3 * noise.step(down, 0, 0.01)


def drips(x, down, name):
    """Single runs from a drain or a fitting: a dark start, a thin wandering tail that widens and pales."""
    random, total = noise.dice(name, "drips"), np.zeros_like(x)
    ragged = noise.cloud(x.shape, (name, "ragged"), 8, 200, 0.8, (1, 8))
    for number in range(DRIPS):
        turn, long, wide = random.random() * 7, 0.55 + 0.4 * random.random(), 0.0035 + 0.004 * random.random()
        middle = (number + 0.5) / DRIPS + 0.0035 * (np.sin(5 * down + turn) + 0.5 * np.sin(13 * down + 2 * turn))
        spread = wide * (0.8 + 1.8 * down)
        far = np.abs(x - middle) / spread
        run = np.exp(-far ** 2) * np.clip(1 - down / long, 0, 1) ** 0.8 * (0.9 + 0.25 * ragged)
        start = np.exp(-(((x - middle) / (2.2 * wide)) ** 2 + ((down - 0.05) / 0.035) ** 2))
        total = np.maximum(total, np.maximum(run, start))
    return total * noise.step(down, 0, 0.02)


def soot(x, down, name):
    """One plume a repeat: dense where the exhaust hits, torn into streaks behind, fading to all sides but the first."""
    streaks = noise.cloud(x.shape, (name, "streaks"), 6, 200, 0.9, (1, 14))
    cloud = noise.cloud(x.shape, (name, "cloud"), 2, 60, 1.4, (1, 2))
    beside = np.abs(2 * x - 1) / (0.92 - 0.30 * down)
    dense = np.clip(1 - beside ** 2.2, 0, 1) * np.clip(1 - down, 0, 1) ** 0.55
    return np.clip(dense * (1.05 + 0.22 * streaks + 0.16 * cloud), 0, 1) * noise.step(1 - down, 0, 0.1)


def make(name):
    """Writes the sheet's pictures."""
    alpha, rgb = np.zeros((SIZE, SIZE), np.float32), np.empty((SIZE, SIZE, 3), np.float32)
    for kind, draw, colour, force in (("edge", edge, DUST, 0.60), ("drips", drips, OIL, 0.72),
                                      ("soot", soot, SOOT, 0.85)):
        low, high = ROWS[kind]
        rows = slice(round((1 - high) * SIZE), round((1 - low) * SIZE))
        count = rows.stop - rows.start
        x, down = np.meshgrid((np.arange(SIZE) + 0.5) / SIZE, (np.arange(count) + 0.5) / count)
        alpha[rows] = np.clip(draw(x.astype(np.float32), down.astype(np.float32), (name, kind)), 0, 1) * force
        rgb[rows] = colour
    tone = noise.cloud(SIZE, (name, "tone"), 4, 120, 1.0)
    rgb = mix(rgb, DUST, 0.12 + 0.10 * noise.step(tone, -1, 2))
    return [pictures.colour(name, rgb, alpha), pictures.comp(name, 1.0, 0.82 + 0.04 * tone, 0.0)]
