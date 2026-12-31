"""The soft parts of a pilot's seat: a seat cushion with a deep slot in front for the control column and two sprung
thigh pads, and a high back cushion that narrows at the shoulders and carries the head.

Shapes from photos 031, 033 and 035 (seats from above and behind) and the crew manual's seat drawing; the sizes are
estimates tied to the plan drawing there (0.52 m wide with its arm rests off, slot 0.13 m wide and 0.21 m deep).
Axes of a seat: x right, y forward, z up from the floor; y = 0 where the back meets the seat.
"""
import math

import numpy as np

from blender.cockpit import sewing, smooth, soft
from blender.cockpit.shapes import Solid

LEAN = math.radians(15)       # of the back from upright, photo 031
SEAT_TOP = 0.540              # above the floor: front edges of the cushions in photo 031, z -0.44 at y -2.10
BACK_FOOT = (-0.045, 0.525)   # where the back cushion's middle line starts (y, z)
BACK_HIGH = 0.65                # photo 031: the tops of the backs are at z 0.10 to 0.14
# half width and half thickness of the back cushion over its height (035: side view of the first officer's seat)
BACK = ((0.000, 0.205, 0.060), (0.063, 0.228, 0.068), (0.163, 0.234, 0.070), (0.280, 0.224, 0.060),
        (0.388, 0.196, 0.050), (0.469, 0.168, 0.052), (0.551, 0.152, 0.060),
        (0.614, 0.146, 0.060), (0.650, 0.142, 0.056))


def fleece(p, size=0.0022):
    """The uneven nap of sheepskin."""
    x, along = p[:, 0], p[:, 1] + p[:, 2]       # on the seat it runs to the front, on the back upwards
    wave = np.sin(173 * x + 2.1 * np.sin(83 * along)) * np.sin(167 * along + 2.3 * np.sin(91 * x))
    wave = wave + 0.6 * np.sin(97 * x - 1.7 * np.sin(61 * along)) * np.sin(103 * along + 2.0 * np.sin(57 * x))
    return size * wave * 0.5


def seat_shape():
    """The seat cushion: a rear part and two thigh pads that roll over the front edge."""
    rear = soft.pill((0.47, 0.34, 0.120), (0, 0.130, SEAT_TOP - 0.062), 0.048)
    whole = rear
    for side in (-1, 1):
        thigh = soft.pill((0.166, 0.360, 0.108), (side * 0.149, 0.345, SEAT_TOP - 0.044), 0.040)
        lip = soft.pill((0.160, 0.095, 0.130), (side * 0.149, 0.478, SEAT_TOP - 0.066), 0.044)
        whole = soft.join(whole, soft.join(thigh, lip, 0.02), 0.028)
    slot = soft.pill((0.128, 0.40, 0.40), (0, 0.47, SEAT_TOP - 0.05), 0.045)
    whole = soft.cut(whole, slot, 0.030)

    def push(p):
        """Dents where one sits, a seam round the top edge, a cross seam where the thigh pads begin, soft folds."""
        x, y, z = p.T
        up = z > SEAT_TOP - 0.05
        dent = -0.012 * np.exp(-((np.abs(x) - 0.09) / 0.07) ** 2 - ((y - 0.10) / 0.12) ** 2)
        cross = -0.004 * np.exp(-((y - 0.285) / 0.006) ** 2)
        rim = -0.0035 * np.exp(-((z - (SEAT_TOP - 0.045)) / 0.005) ** 2)
        folds = 0.0022 * np.sin(38 * x + 21 * y) * np.sin(26 * y - 17 * x + 1.0)
        return up * (dent + cross + fleece(p)) + rim + folds
    return whole, soft.bump(whole, push)


def to_back(p):
    """Places in the back cushion's own axes: across, out of its front, along its height."""
    y, z = p[:, 1] - BACK_FOOT[0], p[:, 2] - BACK_FOOT[1]
    cos, sin = math.cos(LEAN), math.sin(LEAN)
    return p[:, 0], y * cos + z * sin, z * cos - y * sin


def from_back(x, out, high):
    """The other way: a place of the back in the seat's axes."""
    cos, sin = math.cos(LEAN), math.sin(LEAN)
    return x, BACK_FOOT[0] + out * cos - high * sin, BACK_FOOT[1] + out * sin + high * cos


def back_front(high):
    """How far the front of the back cushion stands out at a height: hollow at the shoulders, forward at the head."""
    return np.interp(high, (0, 0.099, 0.199, 0.361, 0.469, 0.569, 0.65),
                     (0.050, 0.075, 0.066, 0.036, 0.034, 0.052, 0.040))


def back_shape():
    """The back cushion."""
    at, wide, thick = np.array(BACK).T

    def far(p):
        x, out, high = to_back(p)
        half, deep = np.interp(high, at, wide), np.interp(high, at, thick)
        fade = np.interp(high, (0, 0.09, 0.325, 0.451, 0.506), (0.6, 1, 1, 0.5, 0.2))
        hollow = 0.016 * np.exp(-(x / 0.11) ** 2) * fade
        middle = back_front(high) - deep - hollow
        q = np.stack([np.abs(x) - half + 0.045, np.abs(out - middle) - deep + 0.045,
                      np.abs(high - BACK_HIGH / 2) - BACK_HIGH / 2 + 0.045], 1)
        return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - 0.045

    def push(p):
        x, out, high = to_back(p)
        front = out > back_front(high) - 0.035
        edge = np.interp(high, at, wide) - 0.040
        seams = -0.0035 * np.exp(-((np.abs(x) - edge) / 0.005) ** 2) - 0.004 * np.exp(-((high - 0.485) / 0.006) ** 2)
        folds = 0.0025 * np.sin(31 * high + 9 * x) * np.sin(23 * x - 14 * high)
        return front * (seams + fleece(p)) + folds
    return far, soft.bump(far, push)


def woolly_seat(p):
    """Above 0 where the sheepskin covers the seat cushion: its top, down to a line round the sides."""
    return p[:, 2] - SEAT_TOP + 0.040 + 0.05 * np.clip((p[:, 1] - 0.46) / 0.06, 0, 1)


def woolly_back(p):
    """Above 0 where it covers the back cushion: the front and the top, a little round the edges."""
    x, out, high = to_back(p)
    front = out - back_front(high) + 0.012 + 0.030 * np.exp(-(x / 0.14) ** 4)     # the last part for the hollow
    over, round_ = high - BACK_HIGH + 0.030, 0.060      # both edges run into each other in an arc
    near = np.maximum(round_ - np.abs(front - over), 0) / round_
    return np.maximum(front, over) + near * near * round_ / 4


# Where the sheepskin is sewn together: across the thighs, and across the back under the head.
SEAMS_SEAT = tuple([(side * x, 0.285, SEAT_TOP) for x in (0.080, 0.150, 0.216)] for side in (-1, 1))
SEAMS_BACK = ([from_back(x, float(back_front(0.485)), 0.485) for x in np.linspace(-0.150, 0.150, 9)],)


def cushion(name, shapes, low, high, woolly, seams, into, parent):
    """One cushion's object. The points between both cloths are moved onto the line where the sheepskin ends.
    Thread shows on the smooth cloth only: in the wool it sinks out of sight."""
    points, faces = soft.skin(shapes[0], low, high, 0.0136, shapes[1])
    ring = np.array(faces)
    wool = woolly(points[ring].mean(1)) > 0
    edge = np.intersect1d(ring[wool], ring[~wool])
    for _ in range(3):
        for measure in (woolly, shapes[1]):
            spots = points[edge]
            slope = np.stack([measure(spots + d) - measure(spots - d) for d in np.eye(3) * 0.002], 1) / 0.004
            size = np.maximum((slope * slope).sum(1), 0.2)
            points[edge] = spots - np.clip(slope * (measure(spots) / size)[:, None], -0.007, 0.007)
    names = ["SHEEPSKIN" if one else "FABRIC" for one in wool]
    solid = Solid().add(points, faces, "FABRIC", slots=names, normals=soft.facing(shapes[1], points, 0.0030))
    tree = sewing.tree_of(points, faces)
    for line in borders(ring[wool]):
        sewing.seam(solid, tree, evened(points[line]), 0.0036, "FABRIC", (-0.0085,), closed=True)
    for line in seams:
        sewing.seam(solid, tree, sewing.even(line, 0.012), 0.0026, "SHEEPSKIN", ())
    made = solid.thing(name, into, parent, sharp=70)
    smooth.unfold(made, panels(points, ring, wool))
    return made


def panels(points, ring, wool):
    """The pieces the cloth is cut from, a number for each face: the sheepskin is one, and each side of the cushion."""
    a, b, c, d = (points[ring[:, i]] for i in range(4))
    out = np.cross(c - a, d - b)
    way = np.abs(out).argmax(1)
    return np.where(wool, 0, 1 + 2 * way + (np.take_along_axis(out, way[:, None], 1)[:, 0] > 0)).tolist()


def borders(faces):
    """The closed lines round a patch of faces, as numbers of points in their order."""
    edges = {(a, b) for face in faces.tolist() for a, b in zip(face, face[1:] + face[:1])}
    ahead, lines = {a: b for a, b in edges if (b, a) not in edges}, []
    while ahead:
        start, here = ahead.popitem()
        line = [start]
        while here != start and here in ahead:
            line.append(here)
            here = ahead.pop(here)
        if len(line) > 12:
            lines.append(line)
    return lines


def evened(line):
    """Every fourth point of a closed line, made smooth: the sewn seam hides the steps of the faces below it."""
    for _ in range(8):
        line = (np.roll(line, 1, 0) + 2 * line + np.roll(line, -1, 0)) / 4
    return line[::4]


def build(name, into, parent):
    """Both cushions as two objects: the back one comes off as a swimming aid."""
    top, foot = SEAT_TOP, BACK_FOOT[1]
    seat = cushion(name + "_CUSHION", seat_shape(), (-0.29, -0.09, top - 0.15), (0.29, 0.57, top + 0.05),
                   woolly_seat, SEAMS_SEAT, into, parent)
    back = cushion(name + "_BACK", back_shape(), (-0.27, -0.36, foot - 0.07), (0.27, 0.10, foot + BACK_HIGH + 0.04),
                   woolly_back, SEAMS_BACK, into, parent)
    return seat, back
