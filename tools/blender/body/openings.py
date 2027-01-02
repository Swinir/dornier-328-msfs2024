"""Where every opening of the body is. All numbers are places seen in the solved photos (001, 005, 006, 008, 009, 010,
013, 015, 019, 020), taken where the line of sight meets the fitted skin; photos agree within about 20 mm.

An outline is a closed list of places on the sheet of surface.py: (back, round).
"""
import functools
import math

from mathutils import Vector

from blender.body import flats, surface

PANE_CORNER = 0.035  # radius, photos 005 and 009
# Middles of the cabin windows, metres behind the nose; those in the two exits are apart.
WINDOWS_LEFT = (5.125, 5.928, 6.715, 7.490, 8.290, 8.880, 9.735, 11.360, 12.480, 13.220)
WINDOWS_RIGHT = (5.100, 5.880, 6.655, 7.420, 8.240, 8.810, 9.720, 10.510, 11.340)
WINDOW_IN_EXIT_LEFT, WINDOW_IN_EXIT_RIGHT = 10.460, 3.895
WINDOW = (0.244, 0.397)  # glass, Fairchild Dornier 1999: 9.6 x 15.6 in
# Doors: front edge, rear edge, top and bottom height, corner radius; the side is -1 for left and 1 for right.
DOORS = {
    "ENTRANCE": (-1, 3.630, 4.385, 0.715, -1.040, 0.085),
    "CARGO": (-1, 13.790, 14.830, 0.560, -0.985, 0.100),
    "SERVICE": (1, 12.225, 12.890, 0.400, -1.075, 0.100),
    "EXIT_LEFT": (-1, 10.222, 10.728, 0.395, -0.508, 0.115),  # opening 0.508 x 0.916 m, type certificate
    "EXIT_RIGHT": (1, 3.644, 4.152, 0.396, -0.512, 0.115),
}

# The seam along the wing fairing's lower edge: (metres behind the nose, height). 005, 006, 008, 009, 013 and 015 agree
# within 20 mm as far as 8.35 m; the rear end is from 019 and 020.
FAIRING_EDGE = ((2.82, 0.790), (3.33, 0.785), (3.95, 0.772), (4.45, 0.745), (5.30, 0.680), (6.12, 0.590), (6.48, 0.550),
                (7.04, 0.478), (7.56, 0.447), (7.94, 0.430), (10.20, 0.430), (11.32, 0.500), (12.08, 0.700),
                (12.60, 0.860))


def fairing_edge(back, above=0.0):
    """The sheet's `round`, on the right side, of the wing fairing's lower edge, or of a line `above` it."""
    return surface.at_height(back, surface.between(FAIRING_EDGE, back) + above, 1)[1]


def rounded(corners, radius, steps):
    """A flat polygon's outline with round corners: `steps` pieces in each."""
    made = []
    for i, corner in enumerate(corners):
        before, after = corners[i - 1], corners[(i + 1) % len(corners)]
        one = _unit(before[0] - corner[0], before[1] - corner[1])
        other = _unit(after[0] - corner[0], after[1] - corner[1])
        half = math.acos(max(-1, min(1, one[0] * other[0] + one[1] * other[1]))) / 2
        reach = radius / math.tan(half)
        way = _unit(one[0] + other[0], one[1] + other[1])
        middle = [corner[k] + way[k] * radius / math.sin(half) for k in (0, 1)]
        start = [corner[k] + one[k] * reach - middle[k] for k in (0, 1)]
        end = [corner[k] + other[k] * reach - middle[k] for k in (0, 1)]
        first = math.atan2(start[1], start[0])
        sweep = (math.atan2(end[1], end[0]) - first + math.pi) % math.tau - math.pi
        for step in range(steps + 1):
            at = first + sweep * step / steps
            made.append((middle[0] + radius * math.cos(at), middle[1] + radius * math.sin(at)))
    return made


def _unit(x, y):
    size = math.hypot(x, y)
    return x / size, y / size


def fine(outline, longest):
    """The closed outline with extra points, so that no step is longer than `longest`."""
    made = []
    for one, other in zip(outline, outline[1:] + outline[:1]):
        parts = max(1, math.ceil(math.dist(one, other) / longest))
        made += [tuple(a + (b - a) * part / parts for a, b in zip(one, other)) for part in range(parts)]
    return made


def door(name, grow=0.0, steps=6):
    """A door's outline on the sheet, `grow` metres larger all round. Heights run along the skin."""
    side, front, rear, top, bottom, radius = DOORS[name]
    return girded(side, front - grow, rear + grow, top, bottom, radius + grow, steps, grow)


def girded(side, front, rear, top, bottom, radius, steps, grow=0.0):
    """A rounded rectangle laid round the body: its height is measured along the skin at its middle."""
    girth = _girth((front + rear) / 2, side)
    high, low = girth.at(top) - grow, girth.at(bottom) + grow
    corners = [(front, high), (rear, high), (rear, low), (front, low)]
    return _wrapped(rounded(corners, radius, steps), girth, 0.07)


def _wrapped(plan, girth, longest):
    """An outline drawn flat, in metres along the body and down from the top at one section, laid on the skin. Its level
    lines stay level on every section it touches, as the doors' edges are in the photos."""
    level, made = girth.at(0.0), []
    for back, along in fine(plan, longest):
        here = _girth(back, girth.side)
        made.append((back, girth.side * here.round(here.at(0.0) + along - level)))
    return made


def window(middle, side, grow=0.0, steps=7):
    """A cabin window's outline on the sheet: straight sides, nearly half-round ends."""
    wide, high = WINDOW[0] / 2 + grow, WINDOW[1] / 2 + grow
    girth = _girth(middle, side)
    level = girth.at(0.0)
    corners = [(middle - wide, level - high), (middle + wide, level - high), (middle + wide, level + high),
               (middle - wide, level + high)]
    return _wrapped(rounded(corners, wide * 0.97, steps), girth, 0.06)


class Girth:
    """The way round the skin at one distance behind the nose: metres from the top against `round`."""

    def __init__(self, back, side, steps=400):
        self.runs, self.back, self.side = [0.0], back, side
        spots = [surface.place(back, side * i / steps) for i in range(steps + 1)]
        self.heights = [spot.z for spot in spots]
        for one, other in zip(spots, spots[1:]):
            self.runs.append(self.runs[-1] + (other - one).length)

    def at(self, z):
        """Metres along the skin down to a height."""
        i = next(i for i in range(len(self.heights) - 1) if self.heights[i + 1] <= z)
        share = (z - self.heights[i]) / (self.heights[i + 1] - self.heights[i])
        return self.runs[i] + share * (self.runs[i + 1] - self.runs[i])

    def round(self, along):
        """The sheet's |round| so many metres along the skin."""
        i = next(i for i in range(len(self.runs) - 1) if self.runs[i + 1] >= along)
        share = (along - self.runs[i]) / (self.runs[i + 1] - self.runs[i])
        return (i + share) / (len(self.runs) - 1)


@functools.lru_cache(maxsize=None)
def _girth(back, side):
    return Girth(back, side)


def pane(name, side, grow=0.0, steps=5, longest=0.05):
    """A windscreen pane's outline on the sheet: straight edges between its corners, on the flat of flats.py."""
    corners = [Vector(corner) for corner in (flats.FRONT_PANE if name == "FRONT" else flats.SIDE_PANE)]
    middle = sum(corners, Vector()) / 4
    across = (corners[3] - corners[0]).normalized()
    up = across.cross((corners[1] - corners[0]).cross(across)).normalized()
    plan = [((corner - middle).dot(across), (corner - middle).dot(up)) for corner in corners]
    sheet, made = flats.FLATS[0 if name == "FRONT" else 1], []
    for right, high in fine(rounded(grown(plan, grow), PANE_CORNER + grow, steps), longest):
        share, rise = 0.5, 0.5
        for _ in range(12):  # the place on the stretched sheet that lies over this point of the plan
            miss = middle + across * right + up * high - Vector(sheet.at(share, rise))
            share += miss.dot(across) / (plan[3][0] - plan[0][0])
            rise += miss.dot(up) / (plan[1][1] - plan[0][1])
        back, around = surface.sheet(sheet.at(share, rise))
        made.append((back, side * abs(around)))
    return made


def grown(corners, by):
    """A flat polygon with every side moved out by the same distance."""
    made = []
    middle = [sum(corner[k] for corner in corners) / len(corners) for k in (0, 1)]
    for i, corner in enumerate(corners):
        lines = []
        for one, other in ((corners[i - 1], corner), (corner, corners[(i + 1) % len(corners)])):
            along = _unit(other[0] - one[0], other[1] - one[1])
            out = (along[1], -along[0])
            if out[0] * (corner[0] - middle[0]) + out[1] * (corner[1] - middle[1]) < 0:
                out = (-out[0], -out[1])
            lines.append((*out, out[0] * corner[0] + out[1] * corner[1] + by))
        (a, b, c), (d, e, f) = lines
        size = a * e - b * d
        made.append(((c * e - b * f) / size, (a * f - c * d) / size))
    return made
