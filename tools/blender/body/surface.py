"""The body's outer skin as a sheet with two coordinates, so that openings can be cut in the flat.

A place on the sheet is (back, round): metres behind the nose, and the way round from -1 (belly, left side) over
0 (top) to 1 (belly, right side). The lines round = UPPER and round = LOWER lie where the wing fairing and the gear
fairing meet the tube, found from the shape itself; between them the way round is measured in metres along the skin.
So a mesh whose rows are lines of the same `round` has its edges along those joints. Space is in Blender's axes.
"""
import functools
import math

import numpy as np
from mathutils import Vector

from airframe.body import Body
from blender.body import flats

BODY = Body()
LENGTH = BODY.length
UPPER, LOWER = 0.24, 0.64
STEP = 0.01      # metres between the sections that are worked out; places between them are interpolated
ANGLES = np.linspace(0.0, math.pi, 481)
FILLET = 5       # the radius is evened out over this many angles each way (33 mrad, about 40 mm), because the fitted
                 # gear fairing starts with a jump of up to 55 mm at 6.6 to 8 m, where its shoulder is radial
# What the fillet leaves of that jump still ripples by up to 4 mm along the gear fairing's joint, and the joint drawn
# there zigzags (#164). So round the joint the radius is evened out along it as well.
ALONG = np.arange(-0.24, 0.25, 0.02)  # metres ahead and behind of the sections that are looked at
EVENED = (6.25, 6.40, 12.30, 12.45)   # behind the nose: the evening out comes in and goes out again
BAND = (0.06, 0.12)                   # radians from the joint: all of it, and none of it
# The height of the line the livery is unrolled round. In the middle it is what paint.py takes by itself; towards the
# nose and the tail it follows the body, or the sheet would fold over there.
PAINT_LINE = ((0.0, -0.92), (0.6, -0.71), (1.5, -0.48), (3.0, -0.28), (4.0, -0.24), (15.0, -0.24), (17.0, 0.0),
              (19.0, 0.207), (LENGTH, 0.362))


def between(knots, at):
    """A smooth curve through knots that never overshoots them (a cubic with limited slopes)."""
    if at <= knots[0][0]:
        return knots[0][1]
    if at >= knots[-1][0]:
        return knots[-1][1]
    i = next(i for i in range(len(knots) - 1) if at <= knots[i + 1][0])
    slopes = [(b[1] - a[1]) / (b[0] - a[0]) for a, b in zip(knots, knots[1:])]

    def tilt(k):
        if k in (0, len(knots) - 1):
            return slopes[min(k, len(slopes) - 1)]
        one, other = slopes[k - 1], slopes[k]
        return 0.0 if one * other <= 0 else 2 * one * other / (one + other)
    (x0, y0), (x1, y1) = knots[i], knots[i + 1]
    gap, t = x1 - x0, (at - x0) / (x1 - x0)
    return ((1 + 2 * t) * (1 - t) ** 2 * y0 + t * (1 - t) ** 2 * gap * tilt(i)
            + t * t * (3 - 2 * t) * y1 + t * t * (t - 1) * gap * tilt(i + 1))


def meeting(back, fairing, end, first, last):
    """The angle from the top where a fairing comes out of the tube, looking from angle `first` to `last`; where
    it stays under the tube, the angle where it begins at all, and None if it does not reach this section."""
    s = BODY.section(back)
    begins = None
    for i in range(601):
        angle = first + (last - first) * i / 600
        far = BODY.fairing(s, angle, fairing + " middle", "%s %s" % (fairing, end), fairing + " half width")
        if far >= BODY.tube(s, angle):
            return angle
        if far > 0 and begins is None:
            begins = angle
    return begins


def _edge(fairing, end, first, last, start, stop, before, after):
    """Knots of a fairing's edge: found every 0.3 m, with smooth ends where there is no fairing."""
    found = np.linspace(start, stop, round((stop - start) / 0.3) + 1)
    return (*before, *((back, meeting(back, fairing, end, first, last)) for back in found), *after)


UPPER_EDGE = _edge("wing fairing", "top", 1.2, 0.3, 2.6, 12.0,
                   ((0.0, 0.80), (1.5, 0.62)), ((13.0, 0.75), (21.0, 0.75)))
LOWER_EDGE = _edge("gear fairing", "bottom", 1.6, 2.8, 7.0, 11.5,  # thin ends: the seam in 005, then the shape's crease
                   ((0.0, 2.05), (5.4, 2.26), (6.44, 2.173), (6.61, 2.163), (6.80, 2.140)),
                   ((11.70, 2.154), (11.89, 2.185), (12.07, 2.210), (12.275, 2.228), (12.4, 2.245), (12.8, 2.330),
                    (13.2, 2.38), (14.5, 2.25), (21.0, 2.05)))


def _fitted(back, angle=None):
    """The fitted shape for flats.py: the height of a section's middle, or the skin's distance from it at an angle."""
    return BODY.curves["widest at"](back) if angle is None else BODY.radius(back, angle)


def _even_jumps(back, section, far):
    """Finds where the radius really jumps between two angles and shares the jump out between them; otherwise the
    fillet would go up and down along the body in steps of one angle."""
    for i in np.flatnonzero(np.abs(np.diff(far)) > 0.012):
        low, high = ANGLES[i], ANGLES[i + 1]
        before, after = far[i], far[i + 1]
        for _ in range(8):
            half = (low + high) / 2
            near_low = abs(BODY.radius(back, half, section) - before) < abs(BODY.radius(back, half, section) - after)
            low, high = (half, high) if near_low else (low, half)
        share = (low - ANGLES[i]) / (ANGLES[1] - ANGLES[0]) - 0.5
        far[i + (share > 0)] += (before - after) * share
    return far


def _fit():
    """The weights of the sections ALONG for the value at the middle of a parabola through them, near ones counting
    more."""
    weight = np.sqrt((1 - np.abs(ALONG / (ALONG[-1] + 0.02)) ** 3) ** 3)
    return np.linalg.pinv(np.vander(ALONG, 3) * weight[:, None])[2] * weight


ALONG_FIT = _fit()


@functools.lru_cache(maxsize=None)
def _radius(back):
    """The skin's distance from the middle of a section at ANGLES, with the fillet."""
    s = BODY.section(back)
    far = _even_jumps(back, s, np.array([BODY.radius(back, angle, s) for angle in ANGLES]))
    weights = np.hanning(2 * FILLET + 3)[1:-1]
    padded = np.concatenate((far[FILLET:0:-1], far, far[-2:-FILLET - 2:-1]))
    return np.convolve(padded, weights / weights.sum(), "valid")


def _evened(back):
    """_radius(), and round the gear fairing's joint the mean along lines beside that joint."""
    far = _radius(round(back, 4))
    first, full, last, gone = EVENED
    share = min((back - first) / (full - first), (gone - back) / (gone - last), 1.0)
    if share <= 0:
        return far
    edge = between(LOWER_EDGE, back)
    beside = [np.interp(ANGLES + between(LOWER_EDGE, back + d) - edge, ANGLES, _radius(round(back + d, 4)))
              for d in ALONG]
    near = np.clip((BAND[1] - np.abs(ANGLES - edge)) / (BAND[1] - BAND[0]), 0.0, 1.0)
    return far + share * near * near * (3 - 2 * near) * (ALONG_FIT @ beside - far)


@functools.lru_cache(maxsize=None)
def _section(back):
    """One section: its points from top to belly (right half), `round` and the angle from the top at each of them.
    The joints' angles are among the points: `round` turns a corner there, and a point between two others would
    wander from the joint (#164)."""
    s = BODY.section(back)
    far = _evened(back)
    far = far + ([flats.drawn_in(back, angle, _fitted) for angle in ANGLES] if 0.75 < back < 3.35 else 0.0)
    edges = [between(UPPER_EDGE, back), between(LOWER_EDGE, back)]
    turns = np.sort(np.concatenate((ANGLES, edges)))
    far = np.interp(turns, ANGLES, far)
    x, z = far * np.sin(turns), s["widest at"] + far * np.cos(turns)
    x[-1] = 0.0
    run = np.concatenate(([0.0], np.cumsum(np.hypot(np.diff(x), np.diff(z)))))
    marks = np.interp(edges, turns, run)
    around = np.interp(run, [0.0, *marks, max(run[-1], 1e-9)], [0.0, UPPER, LOWER, 1.0])
    return x, z, around, s["widest at"], turns


def _beside(back):
    """The worked out sections on both sides of a distance behind the nose, and the share of the second. The round
    nose and the tail's tip bend too much for that: their sections are worked out where they are asked for."""
    if back < 0.6 or back > LENGTH - 0.6:
        return back, back, 0.0
    low = math.floor(back / STEP + 1e-7)
    share = back / STEP - low
    return (low * STEP, low * STEP, 0.0) if share < 1e-5 else (low * STEP, (low + 1) * STEP, share)


@functools.lru_cache(maxsize=None)
def place(back, around):
    """The point of the skin at a place of the sheet."""
    back = min(max(back, 0.0), LENGTH)
    low, high, share = _beside(back)
    spots = []
    for one in (low, high):
        x, z, rounds = _section(one)[:3]
        spots.append((np.interp(abs(around), rounds, x), np.interp(abs(around), rounds, z)))
    x, z = (a + (b - a) * share for a, b in zip(*spots))
    return Vector((math.copysign(x, around), -back, z))


@functools.lru_cache(maxsize=None)
def facing(back, around):
    """The skin's own direction outwards at a place of the sheet, exact whatever the mesh there looks like."""
    if back < 0.004:
        return Vector((0, 1, 0))
    if back > LENGTH - 0.004:
        return Vector((0, -1, 0))
    step, small = min(STEP, back, LENGTH - back), 0.003
    ahead = place(back + step, around) - place(back - step, around)
    if abs(around) < 1e-6 or abs(around) > 1 - 1e-6:   # on the middle plane both sides are the same
        along = Vector((1, 0, 0))
    else:
        side = math.copysign(1.0, around)
        high, low = min(abs(around) + small, 1.0), max(abs(around) - small, 0.0)
        along = place(back, side * high) - place(back, side * low)
    out = ahead.cross(along).normalized()
    middle = Vector((0, -back, _section(_beside(back)[0])[3]))
    return out if out.dot(place(back, around) - middle) > 0 else -out


def sheet(point):
    """The place of the sheet under a point near the skin, looking from the middle of its section."""
    x, y, z = point
    back = min(max(-y, 0.0), LENGTH)
    low, high, share = _beside(back)
    found = []
    for one in (low, high):
        _, _, rounds, middle, turns = _section(one)
        found.append(float(np.interp(math.atan2(abs(x), z - middle), turns, rounds)))
    return back, math.copysign(found[0] + (found[1] - found[0]) * share, x)


def onto(point):
    """The point of the skin nearest to a point close to it, and the direction outwards there."""
    spot = Vector(point)
    for _ in range(3):
        at = sheet(spot)
        near, out = place(*at), facing(*at)
        away = Vector(point) - near
        spot = near + (away - out * away.dot(out))
    at = sheet(spot)
    return place(*at), facing(*at)


def at_height(back, z, side):
    """The place of the sheet at a height above the windows' middle; side is -1 for left and 1 for right."""
    low, high = 0.0, 1.0
    for _ in range(40):
        half = (low + high) / 2
        low, high = (half, high) if place(back, half * side).z > z else (low, half)
    return back, side * (low + high) / 2


def signed(v):
    """The sheet's `round` for a place counted once round from the top over the right side (0 to 2)."""
    v %= 2.0
    return v if v <= 1 else v - 2.0


def paint_line(back):
    """The height the livery is unrolled round at a distance behind the nose."""
    return between(PAINT_LINE, back)
