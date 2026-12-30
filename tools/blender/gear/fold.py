"""Plane geometry for folding legs: turning about pins, and where two links meet.

All folding happens in a plane: the main leg's in (outboard, up), the nose leg's in (forward, up). Angles are in
degrees, counter-clockwise in that plane.
"""
import math

import numpy as np


def turned(point, about, degrees):
    c, s = math.cos(math.radians(degrees)), math.sin(math.radians(degrees))
    x, y = np.asarray(point, float) - about
    return np.asarray(about, float) + np.array([c * x - s * y, s * x + c * y])


def heading(one, other):
    """The direction from one place to another."""
    return math.degrees(math.atan2(other[1] - one[1], other[0] - one[0]))


def wrap(degrees):
    """The same angle between -180 and 180."""
    return (degrees + 180.0) % 360.0 - 180.0


def far(one, other):
    return float(np.hypot(*(np.asarray(other) - np.asarray(one))))


def meet(one, reach, other, other_reach, side):
    """The third corner of a triangle over two places, `reach` from the first and `other_reach` from the second.
    `side` is 1 for the corner on the left of the way from one to the other, -1 for the right."""
    gap = far(one, other)
    ahead = (reach ** 2 - other_reach ** 2 + gap ** 2) / (2 * gap)
    rest = reach ** 2 - ahead ** 2
    if rest < -1e-4:
        raise ValueError("links of %.3f and %.3f do not reach over %.3f" % (reach, other_reach, gap))
    way = (np.asarray(other) - one) / gap
    return np.asarray(one) + way * ahead + side * math.sqrt(max(rest, 0.0)) * np.array([-way[1], way[0]])


def ease(share, start=0.0, end=1.0):
    """0 before `start`, 1 after `end`, smooth between."""
    t = min(1.0, max(0.0, (share - start) / (end - start)))
    return t * t * (3 - 2 * t)
