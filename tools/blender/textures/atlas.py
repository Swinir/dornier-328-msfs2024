"""A livery sheet with what is known of each of its pixels: its place on the aircraft (x right, y forward, z up), the
way it faces, the object it belongs to and how open to the sky it lies. Painting then happens in the aircraft's own
axes, and a part whose texture coordinates change is still painted right."""
import numpy as np
from mathutils.kdtree import KDTree

from blender.textures import noise
from blender.textures.baking import FAR, SHEETS, Bakery

COARSE = 6    # every so many pixels is looked at when the place of a point is searched


class Atlas:
    def __init__(self, material, size):
        self.size, self.pixel = size, SHEETS[material] / size
        bakery = Bakery(material)
        self.names = bakery.names
        self.empty = not self.names
        if not self.empty:
            place = bakery.bake("place", size, 8)
            facing = bakery.bake("NORMAL", size, 2)
            owner = bakery.bake("owner", size, 1)
            shade = bakery.bake("AO", size // 2, 48, 0.6)
        bakery.close()
        if self.empty:
            return
        # of two layers that lie on each other the one that sees more sky is the one that is seen
        under = Bakery(material, True)
        shade = np.maximum(shade, under.bake("AO", size // 2, 48, 0.6))
        under.close()
        self.painted = (place[..., 3] > 0) & (place[..., 0] > 1 - FAR)    # now and then a pixel is baked empty
        fill = nearest(self.painted, 12)
        self.owner = np.where(self.painted, np.rint(owner[..., 0]), -1).astype(np.int16)[fill]
        # the scene has the wheel doors open; in flight nothing shades them
        self.shade = np.where(self.belongs(lambda one: one.startswith("GEAR")), 1, _doubled(_quiet(shade)))
        self.place = place[..., :3][fill]
        self.facing = facing[..., :3][fill]
        self.near = self.painted[fill]     # painted, or close enough to it to be filled for the farther levels
        self.back, self.side, self.up = -self.place[..., 1], self.place[..., 0], self.place[..., 2]
        self._search()

    def belongs(self, wanted):
        """Where the objects lie that are chosen by `wanted`, a function of the name."""
        return np.array([wanted(name) for name in self.names] + [False])[self.owner]

    def _search(self):
        """Prepares finding pixels by their place."""
        half = COARSE // 2
        rows, columns = np.nonzero(self.painted[half::COARSE, half::COARSE])
        self.spots = np.stack([rows, columns], 1) * COARSE + half
        self.tree = KDTree(len(self.spots))
        for number, (row, column) in enumerate(self.spots):
            self.tree.insert(self.place[row, column], number)
        self.tree.balance()

    def find(self, point, reach=0.10):
        """The pixel (row, column) that lies nearest to a point of the aircraft, or None if none is near."""
        _, number, far = self.tree.find(point)
        if number is None or far > reach:
            return None
        row, column = self.spots[number]
        top, left = max(0, row - COARSE), max(0, column - COARSE)
        window = np.s_[top:row + COARSE + 1, left:column + COARSE + 1]
        away = np.where(self.painted[window], ((self.place[window] - np.float32(point)) ** 2).sum(-1), np.inf)
        down, across = np.unravel_index(away.argmin(), away.shape)
        return top + down, left + across

    def way(self, pixel, direction, step=3):
        """How a direction on the aircraft runs over the sheet at a pixel: (rows, columns) for one metre along it."""
        row, column = pixel
        rows = np.clip([row - step, row + step], 0, self.size - 1)
        columns = np.clip([column - step, column + step], 0, self.size - 1)
        ahead = self.place[rows[1], column] - self.place[rows[0], column]
        aside = self.place[row, columns[1]] - self.place[row, columns[0]]
        frame = np.stack([ahead / max(rows[1] - rows[0], 1), aside / max(columns[1] - columns[0], 1)], 1)
        found = np.linalg.lstsq(frame.astype(float), np.asarray(direction, float), rcond=None)[0]
        long = np.linalg.norm(found)
        return found * min(1.0, 1.6 / self.pixel / max(long, 1e-9))    # no longer than true size allows

    def across_rows(self):
        """1 where the air flows along the rows of the picture, 0 where it flows along the columns."""
        run = np.abs(self.back - np.roll(self.back, 5, 1)) - np.abs(self.back - np.roll(self.back, 5, 0))
        return (run > 0).astype(np.float32)

    def edges(self, wanted):
        """How many pixels the objects chosen by `wanted` are away from their own rim, up to 5: 0 outside them."""
        chosen = self.belongs(wanted) & self.painted
        depth, inside = np.zeros(chosen.shape, np.float32), chosen
        for _ in range(5):
            depth += inside
            same = [np.roll(inside & chosen, step, axis) & (np.roll(self.owner, step, axis) == self.owner)
                    for step in (1, -1) for axis in (0, 1)]
            inside = inside & np.logical_and.reduce(same)
        return depth


def nearest(known, steps):
    """For each pixel the index (rows, columns) of a known pixel at most `steps` away, or its own."""
    rows, columns = np.indices(known.shape, np.int32)
    known = known.copy()
    for _ in range(steps):
        for step, axis in ((1, 0), (-1, 0), (1, 1), (-1, 1)):
            take = ~known & np.roll(known, step, axis)
            rows[take], columns[take] = np.roll(rows, step, axis)[take], np.roll(columns, step, axis)[take]
            known |= take
    return rows, columns


def _quiet(shade):
    """The occlusion without the grain of its few samples; what is not painted does not mix in."""
    weight = shade[..., 3].astype(np.float32)
    return noise.soften(shade[..., 0] * weight, 1.6) / np.maximum(noise.soften(weight, 1.6), 1e-3)


def _doubled(field):
    """Twice as many pixels each way, blended."""
    for axis in (0, 1):
        ahead, behind = np.roll(field, -1, axis), np.roll(field, 1, axis)
        pair = np.stack([field * 0.75 + behind * 0.25, field * 0.75 + ahead * 0.25], axis + 1)
        shape = list(field.shape)
        shape[axis] *= 2
        field = pair.reshape(shape)
    return np.clip(field, 0, 1)
