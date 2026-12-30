"""Closed solids for machine parts: turned shapes, bars, pipes, springs, bolts and shapes drawn through rings.

A Part collects the solids of one object as points and faces in the leg's axes (outboard, forward, up); emit.py makes
the object. Every solid is closed and faces outward; solids of one object may push into each other.
"""
import math

import numpy as np

FULL = 2 * math.pi
# Faces round a turned shape by its radius: enough for a smooth outline from a few metres, few enough for the budget.
STEPS = ((0.10, 36), (0.06, 24), (0.035, 18), (0.02, 12), (0.01, 8), (0.005, 6), (0.0, 5))


def steps_round(radius):
    return next(steps for limit, steps in STEPS if radius >= limit)


def vec(*values):
    return np.array(values, float)


def unit(vector):
    vector = np.asarray(vector, float)
    return vector / np.linalg.norm(vector)


def frame(axis, ref=None):
    """Two directions square to an axis, right-handed with it; the first one looks towards `ref` if given."""
    axis = unit(axis)
    ref = vec(0, 0, 1) if ref is None else np.asarray(ref, float)
    if abs(np.dot(unit(ref), axis)) > 0.98:
        ref = vec(0, 1, 0) if abs(axis[1]) < 0.9 else vec(1, 0, 0)
    first = unit(ref - np.dot(ref, axis) * axis)
    return first, np.cross(axis, first)


def curve(points, smooth):
    """A smooth line through points, with `smooth` steps between each two."""
    points = [np.asarray(point, float) for point in points]
    ends = [2 * points[0] - points[1]] + points + [2 * points[-1] - points[-2]]
    line = []
    for a, b, c, d in zip(ends, ends[1:], ends[2:], ends[3:]):
        for step in range(smooth):
            t = step / smooth
            line.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2
                               + (3 * b - a - 3 * c + d) * t ** 3))
    return line + [points[-1]]


def needed(line, off=0.0008):
    """The line without the points that lie within `off` of the straight way past them."""
    kept, last = [line[0]], 0
    for i in range(2, len(line)):
        way = line[i] - line[last]
        way = way / max(float(np.linalg.norm(way)), 1e-9)
        if any(np.linalg.norm(np.cross(point - line[last], way)) > off for point in line[last + 1:i]):
            last = i - 1
            kept.append(line[last])
    return kept + [line[-1]]


def oval(centre, first, second, a, b, power=2.0, steps=20):
    """A ring of points: an ellipse for power 2, boxier for more."""
    ring = []
    for i in range(steps):
        turn = FULL * (i + 0.5) / steps
        x, y = math.cos(turn), math.sin(turn)
        size = (abs(x) ** power + abs(y) ** power) ** (-1 / power)
        ring.append(np.asarray(centre, float) + first * a * size * x + second * b * size * y)
    return ring


class Part:
    """One object: its solids, its origin (a hinge or an axle) and the part it hangs on."""

    def __init__(self, name, origin, on=None, detail=0):
        self.name, self.origin, self.on, self.detail = name, np.asarray(origin, float), on, detail
        self.points, self.faces, self.slots, self.materials = [], [], [], []
        self.slot, self.small, self.motion, self.livery = 0, [], None, None
        self.walls = set()               # points of wells' walls, to be welded where they meet

    def details(self, name, level=1):
        """A second object at the same place for bolts and other small things that far levels drop."""
        made = Part("%s_%s" % (self.name, name), self.origin, self, level)
        self.small.append(made)
        return made

    def use(self, material):
        """The material of whatever is added next."""
        if material not in self.materials:
            self.materials.append(material)
        self.slot = self.materials.index(material)
        return self

    def add(self, points, faces):
        """Adds one closed solid, turned outward."""
        points = np.asarray(points, float)
        inside = sum(np.dot(points[f[0]], np.cross(points[f[i]], points[f[i + 1]]))
                     for f in faces for i in range(1, len(f) - 1))
        if inside < 0:
            faces = [tuple(face)[::-1] for face in faces]
        return self.sheet(points, faces)

    def sheet(self, points, faces):
        """Adds faces as they are."""
        start = len(self.points)
        self.points += list(points)
        self.faces += [tuple(int(i) + start for i in face) for face in faces]
        self.slots += [self.slot] * len(faces)
        return self

    def turn(self, base, axis, profile, steps=None, closed=False):
        """Turns (distance along the axis, radius) points round the axis. An open profile gets flat ends; a closed
        one is the section of a ring."""
        steps = steps or steps_round(max(radius for _, radius in profile))
        first, second = frame(axis)
        base, axis = np.asarray(base, float), unit(axis)
        round_ = [math.cos(FULL * i / steps) * first + math.sin(FULL * i / steps) * second for i in range(steps)]
        points, rings = [], []
        for along, radius in profile:
            if radius < 1e-7:
                rings.append([len(points)] * steps)
                points.append(base + axis * along)
            else:
                rings.append(list(range(len(points), len(points) + steps)))
                points += [base + axis * along + radius * way for way in round_]
        faces = []
        for one, other in list(zip(rings, rings[1:])) + ([(rings[-1], rings[0])] if closed else []):
            for i in range(steps):
                face = dict.fromkeys((one[i], one[(i + 1) % steps], other[(i + 1) % steps], other[i]))
                if len(face) > 2:
                    faces.append(tuple(face))
        if not closed:
            faces += [ring for ring in (rings[0][::-1], rings[-1]) if len(set(ring)) > 1]
        return self.add(points, faces)

    def bar(self, start, stop, radius, steps=None, bevel=None, end_radius=None):
        """A round bar with bevelled ends."""
        start, stop = np.asarray(start, float), np.asarray(stop, float)
        long, end = float(np.linalg.norm(stop - start)), end_radius or radius
        cut = min(0.12 * min(radius, end) if bevel is None else bevel, long * 0.3)
        return self.turn(start, stop - start, [(0, radius - cut), (cut, radius), (long - cut, end), (long, end - cut)],
                         steps)

    def washer(self, centre, axis, inner, outer, wide, steps=None, bevel=0.0015):
        """A ring with a bore, centred on a place."""
        half = wide / 2
        return self.turn(centre, axis, [(-half, inner), (-half, outer - bevel), (bevel - half, outer),
                                        (half - bevel, outer), (half, outer - bevel), (half, inner)], steps,
                                        closed=True)

    def bolt(self, place, axis, radius, high=None, stud=0.0):
        """A hexagon head lying on a place, with a thread end above it if `stud` is given."""
        high, axis = high or radius * 0.8, unit(axis)
        self.turn(place, axis, [(-0.0005, radius), (high * 0.8, radius), (high, radius * 0.8)], 6)
        if stud:
            self.turn(np.asarray(place) + axis * high * 0.9, axis, [(0, radius * 0.5), (stud, radius * 0.45)], 6)
        return self

    def loft(self, rings, closed=False):
        """Faces between rings with the same number of points; `closed` joins the last ring to the first."""
        count, around = len(rings), len(rings[0])
        points = [point for ring in rings for point in ring]
        faces = []
        for i in range(count if closed else count - 1):
            one, other = i * around, (i + 1) % count * around
            faces += [(one + k, one + (k + 1) % around, other + (k + 1) % around, other + k) for k in range(around)]
        if not closed:
            faces += [tuple(range(around))[::-1], tuple(range((count - 1) * around, count * around))]
        return self.add(points, faces)

    def pipe(self, points, radius, smooth=4, steps=None):
        """A pipe or hose along points."""
        line = needed(curve(points, smooth)) if smooth else [np.asarray(point, float) for point in points]
        steps = steps or steps_round(radius)
        ways = [unit(line[min(i + 1, len(line) - 1)] - line[max(i - 1, 0)]) for i in range(len(line))]
        first, rings = frame(ways[0])[0], []
        for place, way in zip(line, ways):
            first = unit(first - np.dot(first, way) * way)
            second = np.cross(way, first)
            rings.append([place + radius * (math.cos(FULL * k / steps) * first + math.sin(FULL * k / steps) * second)
                          for k in range(steps)])
        return self.loft(rings)

    def spring(self, start, stop, radius, wire, turns, steps=6):
        """A coil spring with a straight end on both sides."""
        start, stop = np.asarray(start, float), np.asarray(stop, float)
        first, second = frame(stop - start)
        count = turns * steps
        coil = [start + (stop - start) * (0.08 + 0.84 * i / count)
                + radius * (math.cos(FULL * i / steps) * first + math.sin(FULL * i / steps) * second)
                for i in range(count + 1)]
        return self.pipe([start] + coil + [stop], wire, smooth=0, steps=3)
