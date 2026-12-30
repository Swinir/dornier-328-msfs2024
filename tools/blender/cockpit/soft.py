"""Shapes that flow into each other, such as a moulded yoke or a cushion: described by how far a place is from the
surface (negative inside), then turned into a mesh of even quads.

A shape is a function from an array of places (n, 3) to distances. Shapes are joined with join(), which leaves a
fillet, and cut with cut().
"""
import numpy as np


def ball(at, radius):
    at = np.array(at, float)
    return lambda p: np.linalg.norm(p - at, axis=1) - radius


def pill(size, at=(0, 0, 0), round_=0.02, turn=None):
    """A box with round edges; `size` is the whole size, `turn` a 3x3 matrix of its axes in columns."""
    half, at = np.array(size, float) / 2 - round_, np.array(at, float)

    def far(p):
        q = p - at
        if turn is not None:
            q = q @ np.array(turn, float)
        q = np.abs(q) - half
        return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - round_
    return far


def rope(path, sizes, flat=1.0, across=(0, 1, 0)):
    """A bar along a path with a radius at each point. `flat` makes it that much thicker along `across`."""
    path, sizes, across = np.array(path, float), np.array(sizes, float), np.array(across, float)
    squeeze = np.eye(3) + (1 / flat - 1) * np.outer(across, across)
    path = path @ squeeze

    def far(p):
        p, best = p @ squeeze, None
        for a, b, r, s in zip(path, path[1:], sizes, sizes[1:]):
            step = b - a
            t = np.clip((p - a) @ step / (step @ step), 0, 1)
            one = np.linalg.norm(p - a - t[:, None] * step, axis=1) - (r + (s - r) * t)
            best = one if best is None else np.minimum(best, one)
        return best
    return far


def smooth_path(points, parts=6):
    """More points on a smooth curve through the given ones (each may carry a radius as a last number)."""
    p = np.array(points, float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for i in range(1, len(p) - 2):
        for t in np.arange(parts) / parts:
            out.append(0.5 * (2 * p[i] + (p[i + 1] - p[i - 1]) * t
                              + (2 * p[i - 1] - 5 * p[i] + 4 * p[i + 1] - p[i + 2]) * t * t
                              + (3 * p[i] - p[i - 1] - 3 * p[i + 1] + p[i + 2]) * t ** 3))
    return np.array(out + [p[-2]])


def join(one, other, fillet=0.01):
    """Both shapes together with a fillet where they meet."""
    def far(p):
        a, b = one(p), other(p)
        near = np.maximum(fillet - np.abs(a - b), 0) / fillet
        return np.minimum(a, b) - near * near * fillet / 4
    return far


def cut(one, other, fillet=0.004):
    """The first shape without the second, with a rounded edge."""
    whole = join(lambda p: -one(p), other, fillet)
    return lambda p: -whole(p)


def bump(one, push):
    """A shape whose surface is moved outwards by a function of the place: seams, folds, fleece."""
    return lambda p: one(p) - push(p)


def skin(shape, low, high, step, fine=None):
    """Points and quads of the surface inside a block of space: one point per small cube that the surface crosses,
    then moved onto the surface. `fine` is the same shape with folds and seams: they only move the points."""
    low, high = np.array(low, float), np.array(high, float)
    count = np.ceil((high - low) / step).astype(int) + 1
    axes = [low[i] + np.arange(count[i]) * step for i in range(3)]
    grid = np.stack(np.meshgrid(*axes, indexing="ij"), -1)
    value = shape(grid.reshape(-1, 3)).reshape(count)
    inside = value < 0
    cells = tuple(count - 1)
    some, every = np.zeros(cells, bool), np.ones(cells, bool)
    for i, j, k in np.ndindex(2, 2, 2):
        part = inside[i:i + cells[0], j:j + cells[1], k:k + cells[2]]
        some |= part
        every &= part
    active = some & ~every
    number = np.full(cells, -1)
    number[active] = np.arange(active.sum())
    points = low + (np.argwhere(active) + 0.5) * step
    points = _settle(fine or shape, points, step)
    faces = []
    for axis in range(3):
        faces += _quads(inside, number, axis)
    if fine:
        ring = np.array(faces)
        for weight in (0.6, 0.6, 0.35):
            points = _even(points, ring, weight)
            points = _settle(fine, points, step * 0.35)
        points = _even(points, ring, 0.35)
    return points, faces


def facing(shape, points, tiny=0.0006):
    """The way out of a shape at points on its surface: its own normals, which show no triangles."""
    slope = np.stack([shape(points + d) - shape(points - d) for d in np.eye(3) * tiny], 1)
    return slope / np.maximum(np.linalg.norm(slope, axis=1, keepdims=True), 1e-12)


def _even(points, ring, weight):
    """Moves every point some way to the middle of the faces round it, so that no fold stays in the net."""
    total, count = np.zeros_like(points), np.zeros(len(points))
    middles = points[ring].mean(1)
    for corner in ring.T:
        np.add.at(total, corner, middles)
        np.add.at(count, corner, 1)
    return points + (total / np.maximum(count, 1)[:, None] - points) * weight


def _settle(shape, points, step):
    """Moves points onto the surface along its slope, not further than half a cube."""
    start, tiny = points.copy(), step * 0.05
    for _ in range(5):
        slope = np.stack([shape(points + d) - shape(points - d) for d in np.eye(3) * tiny], 1) / (2 * tiny)
        size = np.maximum((slope * slope).sum(1), 0.05)
        points = points - slope * (shape(points) / size)[:, None]
        points = start + np.clip(points - start, -0.6 * step, 0.6 * step)
    return points


def _quads(inside, number, axis):
    """The quads across every grid edge along one axis whose ends lie on different sides of the surface."""
    a, b = [i for i in range(3) if i != axis]
    ahead = np.roll(inside, -1, axis)
    cross = inside != ahead
    index = np.argwhere(cross)
    limit = np.array(inside.shape) - 1
    keep = (index[:, axis] < limit[axis]) & (index[:, a] > 0) & (index[:, b] > 0)
    keep &= (index[:, a] < limit[a]) & (index[:, b] < limit[b])
    index = index[keep]
    da, db = np.eye(3, dtype=int)[a], np.eye(3, dtype=int)[b]
    ring = np.stack([number[tuple((index - i * da - j * db).T)] for i, j in ((0, 0), (1, 0), (1, 1), (0, 1))], 1)
    out = inside[tuple(index.T)]
    if axis == 1:
        out = ~out
    ring[~out] = ring[~out][:, ::-1]
    return ring.tolist()
