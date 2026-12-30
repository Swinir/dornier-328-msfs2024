"""Seamless random patterns: the raw material of every surface.

A pattern is an array of `size` by `size` numbers that joins itself on all four sides. Row 0 is the top. The same
name always gives the same pattern. Lengths are given in waves per tile: for a tile of 1 m, 100 waves are 10 mm long.
"""
import zlib

import numpy as np


def dice(*name):
    """The random numbers that belong to a name."""
    return np.random.default_rng(zlib.crc32(" ".join(map(str, name)).encode()))


def level(field):
    """The pattern with a mean of 0 and a spread of 1."""
    field = field - field.mean()
    return (field / max(field.std(), 1e-12)).astype(np.float32)


def waves(shape):
    """How many waves per tile each term of a pattern's spectrum has, across and down."""
    high, wide = shape
    return np.fft.rfftfreq(wide, 1 / wide)[None, :], np.fft.fftfreq(high, 1 / high)[:, None]


def cloud(size, name, coarse, fine, fall=1.0, stretch=(1.0, 1.0)):
    """Soft noise of all lengths between `coarse` and `fine` waves per tile. `fall` says how much weaker the fine
    ones are. `stretch` draws the pattern out: (8, 1) gives streaks that run across."""
    shape = (size, size) if np.isscalar(size) else size
    across, down = waves(shape)
    far = np.hypot(across * stretch[0], down * stretch[1])
    keep = np.clip(far / coarse, 0, 1) ** 4 * np.exp(-(far / fine) ** 4)
    keep = np.where(far > 0, keep * np.maximum(far, 1e-6) ** -fall, 0)
    white = dice(name).standard_normal(shape, np.float32)
    return level(np.fft.irfft2(np.fft.rfft2(white) * keep, shape))


def soften(field, pixels):
    """The pattern blurred, still seamless. `pixels` is one spread, or one across and one down."""
    wide, high = (pixels, pixels) if np.isscalar(pixels) else pixels
    across, down = waves(field.shape)
    keep = np.exp(-2 * np.pi ** 2 * ((across * wide / field.shape[1]) ** 2 + (down * high / field.shape[0]) ** 2))
    return np.fft.irfft2(np.fft.rfft2(field) * keep, field.shape).astype(np.float32)


def step(field, low, high):
    """0 below `low`, 1 above `high` and smooth in between."""
    share = np.clip((field - low) / (high - low), 0, 1)
    return share * share * (3 - 2 * share)


def grid(size):
    """Where each pixel's middle lies in the tile, from 0 to 1: across, and up from the bottom."""
    line = (np.arange(size, dtype=np.float32) + 0.5) / size
    return np.meshgrid(line, line[::-1])


def cells(size, name, count, jitter=0.9, bend=None):
    """A tile of `count` by `count` irregular cells. Gives, in widths of a cell, how far each pixel is from its cell's
    middle and from the edge of the cell, and a random number of the cell. `bend` = (across, up) shifts the places."""
    random = dice(name)
    spots = 0.5 + (random.random((count, count, 2), np.float32) - 0.5) * jitter
    marks = random.random((count, count), np.float32)
    across, up = grid(size)
    if bend is not None:
        across, up = across + bend[0], up + bend[1]
    across, up = across * count, up * count
    column, row = np.floor(across).astype(int), np.floor(up).astype(int)
    first = np.full(across.shape, 9.0, np.float32)
    second, mark = first.copy(), np.zeros_like(first)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            i, j = (row + dy) % count, (column + dx) % count
            far = np.hypot(column + dx + spots[i, j, 0] - across, row + dy + spots[i, j, 1] - up)
            nearer = far < first
            second = np.where(nearer, first, np.minimum(second, far))
            mark = np.where(nearer, marks[i, j], mark)
            first = np.where(nearer, far, first)
    return first, (second - first) / 2, mark


def scratches(size, name, count, length, bend=0.15, direction=None, spread=np.pi):
    """Thin scratches, about one pixel wide, with strengths from 0 to 1. `length` is the longest, in tiles.
    `direction` in radians with a `spread` makes them run roughly one way."""
    random, field = dice(name), np.zeros((size, size), np.float32)
    start = random.random((count, 2)) * size
    turn = (direction or 0.0) + (random.random(count) * 2 - 1) * spread / 2
    curve = (random.random(count) - 0.5) * 2 * bend
    long = length * size * (0.15 + 0.85 * random.random(count) ** 2)
    force = 0.2 + 0.8 * random.random(count) ** 3
    for i in range(count):
        way = np.linspace(0, 1, max(4, int(long[i] * 1.5)))
        heading = turn[i] + curve[i] * way
        x = start[i, 0] + np.cumsum(np.cos(heading)) * long[i] / len(way)
        y = start[i, 1] + np.cumsum(np.sin(heading)) * long[i] / len(way)
        fade = force[i] * np.sin(np.pi * np.clip(way, 0.02, 0.98)) ** 0.5 / 1.5
        left, top = np.floor(x).astype(int), np.floor(y).astype(int)
        for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1)):
            weight = np.abs(1 - dx - (x - left)) * np.abs(1 - dy - (y - top))
            np.add.at(field, ((top + dy) % size, (left + dx) % size), fade * weight)
    return np.minimum(field, 1.0)


def specks(size, name, count, small, large, ragged=0.35):
    """`count` small ragged spots with radii between `small` and `large` in tiles: 1 inside, 0 outside."""
    random, field = dice(name), np.zeros((size, size), np.float32)
    rough = cloud(size, (name, "edge"), size / 24, size / 5)
    reach = int(np.ceil(large * size * 1.8)) + 2
    steps = np.arange(-reach, reach + 1)
    for _ in range(count):
        x, y = random.random(2) * size
        radius = (small + (large - small) * random.random() ** 3) * size
        shape, turn = 1 + 0.8 * random.random(), random.random() * np.pi
        rows, columns = (int(y) + steps) % size, (int(x) + steps) % size
        dx, dy = np.meshgrid(steps + int(x) - x, steps + int(y) - y)
        long, wide = dx * np.cos(turn) + dy * np.sin(turn), dy * np.cos(turn) - dx * np.sin(turn)
        far = np.hypot(long / shape, wide * shape) / radius + ragged * rough[np.ix_(rows, columns)] * 0.5
        spot = np.clip((1 - far) * radius + 0.5, 0, 1)
        field[np.ix_(rows, columns)] = np.maximum(field[np.ix_(rows, columns)], spot)
    return field
