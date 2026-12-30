"""Flat machine parts: plates of any outline with holes, links between two pins, blocks.

Outlines are lists of (x, y) in the plate's own plane.
"""
import math

import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

from blender.gear.solids import FULL, unit


def circle(x, y, radius, steps=12):
    return [(x + radius * math.cos(FULL * i / steps), y + radius * math.sin(FULL * i / steps)) for i in range(steps)]


def box(left, bottom, right, top):
    return [(left, bottom), (right, bottom), (right, top), (left, top)]


def rounded(corners, radii, steps=2):
    """An outline with its corners rounded, by one radius or one for each corner."""
    radii = radii if np.ndim(radii) else [radii] * len(corners)
    line = []
    for i, radius in enumerate(radii):
        before, here, after = (np.array(corners[(i + k) % len(corners)], float) for k in (-1, 0, 1))
        one, other = before - here, after - here
        long, wide = np.hypot(*one), np.hypot(*other)
        one, other = one / long, other / wide
        half = math.acos(max(-1.0, min(1.0, float(np.dot(one, other))))) / 2
        if radius <= 0 or half > 1.5:
            line.append(tuple(here))
            continue
        cut = min(radius / math.tan(half), 0.45 * long, 0.45 * wide)
        radius = cut * math.tan(half)
        middle = here + unit(one + other) * radius / math.sin(half)
        start, stop = here + one * cut - middle, here + other * cut - middle
        begin = math.atan2(start[1], start[0])
        sweep = (math.atan2(stop[1], stop[0]) - begin + math.pi) % FULL - math.pi
        line += [(middle[0] + radius * math.cos(begin + sweep * k / steps),
                  middle[1] + radius * math.sin(begin + sweep * k / steps)) for k in range(steps + 1)]
    return line


def area(outline):
    pairs = zip(outline, outline[1:] + outline[:1])
    return sum(one[0] * other[1] - other[0] * one[1] for one, other in pairs) / 2


def shrunk(outline, by):
    """An outline moved inward by a distance; a hole, which runs the other way round, grows."""
    line, count = [], len(outline)
    for i in range(count):
        before, here, after = (np.array(outline[(i + k) % count], float) for k in (-1, 0, 1))
        one, other = unit(here - before), unit(after - here)
        middle = np.array([-one[1] - other[1], one[0] + other[0]])
        line.append(tuple(here + 2 * by * middle / max(float(np.dot(middle, middle)), 0.3)))
    return line


def within(place, outline):
    inside = False
    for (x, y), (x2, y2) in zip(outline, outline[1:] + outline[:1]):
        if (y > place[1]) != (y2 > place[1]) and place[0] < (x2 - x) * (place[1] - y) / (y2 - y) + x:
            inside = not inside
    return inside


def fill(loops):
    """Triangles over a flat outline (the first loop) with holes (the others)."""
    flat, borders = [], []
    for loop in loops:
        start = len(flat)
        flat += loop
        borders += [(start + k, start + (k + 1) % len(loop)) for k in range(len(loop))]
    _, _, faces, origin, _, _ = delaunay_2d_cdt([Vector(place) for place in flat], borders, [], 0, 1e-9)
    if len(origin) != len(flat):
        raise ValueError("the plate's outline crosses itself")
    found = []
    for face in faces:
        face = [origin[i][0] for i in face]
        corners = [flat[i] for i in face]
        middle = np.mean(corners, axis=0)
        if within(middle, loops[0]) and not any(within(middle, hole) for hole in loops[1:]):
            found.append(tuple(face if area(corners) > 0 else face[::-1]))
    return found


def plate(part, outline, holes, thick, middle, right, up, bevel=0.0015):
    """A plate whose middle plane goes through a place, spanned by two directions, with bevelled rims."""
    right, up = unit(right), unit(up)
    out = unit(np.cross(right, up))
    loops = [outline if area(outline) > 0 else outline[::-1]]
    loops += [hole[::-1] if area(hole) > 0 else hole for hole in holes]
    levels = [(shrunk(loop, bevel), loop) for loop in loops]
    points, faces, starts = [], [], []
    for (small, large) in levels:
        count, start = len(large), len(points)
        starts.append((start, count))
        for line, high in ((small, -thick / 2), (large, bevel - thick / 2), (large, thick / 2 - bevel),
                           (small, thick / 2)):
            points += [np.asarray(middle, float) + right * x + up * y + out * high for x, y in line]
        for level in range(3):
            low = start + level * count
            faces += [(low + k, low + (k + 1) % count, low + count + (k + 1) % count, low + count + k)
                      for k in range(count)]
    bottom = [start + k for start, count in starts for k in range(count)]
    top = [start + 3 * count + k for start, count in starts for k in range(count)]
    for face in fill([small for small, _ in levels]):
        faces += [tuple(top[i] for i in face), tuple(bottom[i] for i in face[::-1])]
    return part.add(points, faces)


def link(part, one, other, eye, other_eye, wide, thick, axis, bore=0.0, slot=None, steps=5):
    """A flat link between two pins that point along an axis: round eyes of two radii, `wide` between them, with
    bores for the pins and a long slot half as long as the link if `slot` gives its width."""
    one, other, axis = np.asarray(one, float), np.asarray(other, float), unit(axis)
    right = unit((other - one) - np.dot(other - one, axis) * axis)
    up, long = np.cross(axis, right), float(np.dot(other - one, right))
    start, stop = (math.asin(min(0.95, wide / 2 / radius)) for radius in (eye, other_eye))
    outline = [(eye * math.cos(turn), eye * math.sin(turn)) for turn in np.linspace(start, FULL - start, steps * 2)]
    outline += [(long + other_eye * math.cos(turn), other_eye * math.sin(turn))
                for turn in np.linspace(math.pi + stop, 3 * math.pi - stop, steps * 2)]
    holes = [circle(0, 0, bore, 10), circle(long, 0, bore, 10)] if bore else []
    if slot:
        holes.append(rounded(box(long * 0.28, -slot / 2, long * 0.72, slot / 2), slot * 0.45))
    return plate(part, outline, holes, thick, one, right, up)


def block(part, middle, right, up, wide, high, deep, bevel=0.002):
    """A box centred on a place, its sides along two directions."""
    return plate(part, box(-wide / 2, -high / 2, wide / 2, high / 2), [], deep, middle, right, up, bevel)
