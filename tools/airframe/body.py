"""The Dornier 328's body from the curves in data/airframe-shape.json: the tube with its nose and tail cone,
the fairing over the wing's middle and the fairing round the main landing gear.

The curves were fitted to the outlines of real aircraft in photos: see tools/fit_airframe.py. They run over the distance
behind the nose in metres. Heights are from the row of cabin windows, widths from the middle plane.
A section of the tube is a rounded shape round its widest height, with a power of its own above and below (2 is
an ellipse). Each fairing's section is part of an ellipse; its edge is the line where it meets the tube. The skin
is one surface: the outermost of the three, with a small fillet where they meet.

Every shape is the left half, as in model/shapes.py: +X left, Y up, Z forward, the nose at z = 0.
"""
import bisect
import json
import math
import pathlib

from model import mesh, shapes

DATA = pathlib.Path(__file__).resolve().parent.parent.parent / "data" / "airframe-shape.json"


def point(data, name):
    """A named point of the file; a leading - is the same point on the right side."""
    left, up, back = data["points"][name.lstrip("-")]
    return (-left if name[0] == "-" else left, up, back)


def blend(one, other, size):
    """The greater of two radii, with a fillet of about this size where they are equal."""
    return (one + other + math.hypot(one - other, size)) / 2


class Curve:
    """A natural cubic spline: its curvature never jumps, so reflections on the skin run clean.

    It is drawn over an angle that goes from 0 at the nose to pi at the tail and stretches both ends, so that a
    round nose is a plain curve too."""

    def __init__(self, knots, length):
        self.length = length
        self.at, self.values = [self.angle(back) for back, _ in knots], [value for _, value in knots]
        gaps = [b - a for a, b in zip(self.at, self.at[1:])]
        slopes = [(b - a) / gap for a, b, gap in zip(self.values, self.values[1:], gaps)]
        self.bends, share, rest = [0.0] * len(knots), [0.0], [0.0]
        for i in range(1, len(knots) - 1):  # the usual three-term equations, solved from the front and back again
            down = 2 * (gaps[i - 1] + gaps[i]) - gaps[i - 1] * share[-1]
            rest.append((6 * (slopes[i] - slopes[i - 1]) - gaps[i - 1] * rest[-1]) / down)
            share.append(gaps[i] / down)
        for i in range(len(knots) - 2, 0, -1):
            self.bends[i] = rest[i] - share[i] * self.bends[i + 1]

    def angle(self, back):
        return math.acos(max(-1.0, min(1.0, 1 - 2 * back / self.length)))

    def __call__(self, back):
        at = max(self.at[0], min(self.at[-1], self.angle(back)))
        i = max(0, min(len(self.at) - 2, bisect.bisect_right(self.at, at) - 1))
        gap = self.at[i + 1] - self.at[i]
        b = (at - self.at[i]) / gap
        a = 1 - b
        return (a * self.values[i] + b * self.values[i + 1]
                + ((a ** 3 - a) * self.bends[i] + (b ** 3 - b) * self.bends[i + 1]) * gap * gap / 6)


class Body:
    """The body's curves, its sections and its skin."""

    def __init__(self, data=None):
        shape = (data or json.loads(DATA.read_text(encoding="utf-8")))["body"]
        self.length = shape["length"]
        self.curves = {name: Curve(knots, self.length) for name, knots in shape["curves"].items()}
        self.over = [shape["curves"]["wing fairing top"][i][0] for i in (0, -1)]    # where each fairing is
        self.under = [shape["curves"]["gear fairing bottom"][i][0] for i in (0, -1)]

    def section(self, back):
        """The curves' values at a distance behind the nose."""
        return {name: curve(back) for name, curve in self.curves.items()}

    @staticmethod
    def tube(s, turn):
        """From the middle of the widest height to the tube's skin; turn is 0 at the top and pi at the bottom."""
        side, up = abs(math.sin(turn)), math.cos(turn)
        high = s["top"] - s["widest at"] if up >= 0 else s["widest at"] - s["bottom"]
        power = s["power above"] if up >= 0 else s["power below"]
        return ((side / max(s["half width"], 1e-6)) ** power + (abs(up) / max(high, 1e-6)) ** power) ** (-1 / power)

    @staticmethod
    def fairing(s, turn, middle, end, half_width):
        """From the middle of the tube's widest height to the far side of a fairing's ellipse, which has a middle
        height of its own and reaches up or down to `end`; 0 where that line misses the ellipse."""
        side, up, high = math.sin(turn), math.cos(turn), max(abs(s[end] - s[middle]), 0.05)
        wide, start = max(s[half_width], 0.03), (s["widest at"] - s[middle]) / high
        a, b, c = (side / wide) ** 2 + (up / high) ** 2, up * start / high, start ** 2 - 1
        return (-b + math.sqrt(b * b - a * c)) / a if b * b > a * c else 0.0

    def radius(self, back, turn, s=None):
        """From the middle of the widest height to the outermost skin; s is the section there, if known."""
        s = s or self.section(back)
        found = self.tube(s, turn)
        for upper, (low, high), name, end, size in ((True, self.over, "wing fairing", "top", 0.06),
                                                    (False, self.under, "gear fairing", "bottom", 0.10)):
            if (turn < math.pi / 2) == upper and low < back < high:
                other = self.fairing(s, turn, name + " middle", "%s %s" % (name, end), name + " half width")
                found = blend(found, other, size * min(1.0, (back - low) / 0.8, (high - back) / 0.8))
        return found

    def outside(self, point):
        """How far a point (x, height, distance behind the nose) lies outside the skin, seen from the middle of
        its section; negative inside."""
        x, height, back = point
        up = height - self.curves["widest at"](back)
        return math.hypot(x, up) - self.radius(back, math.atan2(abs(x), up))

    def ring(self, back, around, fine=8):
        """The left half of a section from top to bottom: `around` steps of the same length along the skin, so
        that the shoulder of a fairing, which runs almost straight away from the middle, gets its share."""
        s, line, run = self.section(back), [], [0.0]
        for part in range(around * fine + 1):
            turn = math.pi * part / (around * fine)
            far = self.radius(back, turn, s)
            line.append((far * math.sin(turn), s["widest at"] + far * math.cos(turn)))
        for one, other in zip(line, line[1:]):
            run.append(run[-1] + math.dist(one, other))
        points, i = [(0.0, line[0][1], -back)], 0
        for part in range(1, around):
            goal = run[-1] * part / around
            while run[i + 1] < goal:
                i += 1
            share = (goal - run[i]) / (run[i + 1] - run[i])
            points.append((*(a + (b - a) * share for a, b in zip(line[i], line[i + 1])), -back))
        return points + [(0.0, line[-1][1], -back)]

    def skin(self, along=320, around=96):
        """The left half of the body, closed: `along` steps from the nose to the tail, closer together at both
        ends, and `around` faces from the top round the left side to the bottom."""
        rings = [self.ring(self.length * (1 - math.cos(math.pi * step / along)) / 2, around)
                 for step in range(1, along)]
        nose, tail = (self.curves["widest at"](back) for back in (0.0, self.length))
        return mesh.smooth(shapes.loft(rings, (0.0, nose, 0.0), (0.0, tail, -self.length)), half=True)
