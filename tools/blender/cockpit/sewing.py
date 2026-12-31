"""What holds a cushion's cloth together: piped seams with a row of stitches beside them, laid on the cushion."""
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

PITCH, LONG, THICK = 0.0068, 0.0050, 0.00060       # metres from stitch to stitch, of a stitch, and its half width
THREAD = "PLASTIC_GREY"


def tree_of(points, faces):
    return BVHTree.FromPolygons([tuple(map(float, one)) for one in points], [list(map(int, one)) for one in faces])


def even(line, step, closed=False):
    """Points at even distances along a line."""
    line = np.array(line, float)
    line = np.vstack([line, line[:1]]) if closed else line
    way = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
    spots = np.linspace(0, way[-1], max(2, round(way[-1] / step)) + 1)
    return np.stack([np.interp(spots, way, line[:, i]) for i in range(3)], 1)


def stitch(solid, start, stop, up, thick=THICK, material=THREAD):
    """One stitch between two holes in the cloth: a flat thread of six points, since there are thousands of them."""
    ahead = stop - start
    side, under, high = up.cross(ahead).normalized() * thick * 0.8, up * thick * 0.4, up * thick
    near, far = start + ahead * 0.18 + high, start + ahead * 0.82 + high
    points = [start - under, near - side, near + side, far - side, far + side, stop - under]
    flat = [(way * thick, share * ahead.length) for way, share in ((0, 0), (1, 0.18), (-1, 0.18), (1, 0.82),
                                                                   (-1, 0.82), (0, 1))]
    faces = [(0, 1, 2), (1, 3, 4, 2), (3, 5, 4)]
    if (points[1] - points[0]).cross(points[2] - points[0]).dot(up) < 0:
        faces = [face[::-1] for face in faces]
    solid.add(points, faces, material, uv=[flat[i] for face in faces for i in face])


def stitches(solid, tree, line, off, closed=False, material=THREAD):
    """One row of thread beside a line, `off` metres to its left as seen from outside."""
    spots = even(line, PITCH, closed)
    for a, b in zip(spots, spots[1:]):
        middle, ahead = Vector((a + b) / 2), Vector(b - a).normalized()
        here, out, _, _ = tree.find_nearest(middle)
        here, out, _, _ = tree.find_nearest(here + out.cross(ahead) * off)
        way = (ahead - out * ahead.dot(out)).normalized() * LONG / 2
        stitch(solid, here - way, here + way, out, material=material)


def eased(line, closed, rounds=1):
    """The line without the small steps it has from the points of the cushion's skin."""
    line = np.array(line, float)
    for _ in range(rounds):
        soft = (np.roll(line, 1, 0) + 2 * line + np.roll(line, -1, 0)) / 4
        line = soft if closed else np.vstack([line[:1], soft[1:-1], line[-1:]])
    return line


def piping(solid, tree, line, radius, material, closed=False, sunk=0.15):
    """A cord sewn into a seam: a round bead that lies partly in the cloth."""
    beads = []
    for spot in eased(line, closed):
        here, out, _, _ = tree.find_nearest(Vector(spot))
        beads.append(here + out * radius * (1 - 2 * sunk))
    solid.tube(beads, [radius] * len(beads), material, sides=8, closed=closed)


def seam(solid, tree, line, radius, material, rows=(-0.0075, 0.0075), closed=False):
    """A piped seam with its stitches."""
    piping(solid, tree, line, radius, material, closed)
    for off in rows:
        stitches(solid, tree, line, off, closed)
