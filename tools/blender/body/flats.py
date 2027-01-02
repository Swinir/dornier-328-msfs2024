"""The flat places of the nose: in photos 005, 009 and 015 every edge of the windscreen's panes is straight, while the
fitted shape bulges up to 80 mm between their corners. Each pane is a sheet stretched between its four corners, and the
corners stay where they are. Round the panes the skin bends as little as it can between those sheets and the fitted
shape, as a thin plate would, so that no hollow or ridge shows where they meet (issue 161).
Plain Python, so that the tests can measure the skin without Blender."""
import functools
import math

# Corners as (x, y, z) on the skin, right side, where the lines of sight of photos 001, 005, 009, 013 and 015 meet it:
# front pane from its low inner corner over the top to the low outer one, the side pane from its low front corner
# over the top to the low rear one.
FRONT_PANE = ((0.060, -1.262, 0.085), (0.052, -1.755, 0.462), (0.595, -2.250, 0.492), (0.822, -1.982, 0.124))
SIDE_PANE = ((0.866, -2.062, 0.121), (0.630, -2.350, 0.500), (0.755, -2.870, 0.530), (1.105, -2.890, 0.026))
# The change to the fitted shape is worked out on a grid of distances behind the nose and of angles from the top, and
# is none at the grid's edges: these are estimates, far enough that no edge shows.
FRONT, AFT, DOWN = 0.55, 3.45, 2.0  # metres, metres, radians
STEP, TURN = 0.04, 0.045            # of the grid: metres and radians
GIRTH = 0.9                         # metres of skin to a radian, about, round the windscreen
SOFT = 0.4                          # metres, estimate: how far the change reaches before it fades


def _minus(a, b):
    return [p - q for p, q in zip(a, b)]


def _between(a, b, share):
    return [p + (q - p) * share for p, q in zip(a, b)]


def _cross(a, b):
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]


def _unit(a):
    return [p / math.hypot(*a) for p in a]


def _det(a, b, c):
    return (a[0] * (b[1] * c[2] - b[2] * c[1]) - b[0] * (a[1] * c[2] - a[2] * c[1])
            + c[0] * (a[1] * b[2] - a[2] * b[1]))


class Flat:
    """A sheet stretched between four corners: `across` runs from the first two corners to the last two, `up` from
    the low edge to the top one, both 0 to 1."""

    def __init__(self, corners):
        self.low, self.high, self.high2, self.low2 = corners
        self.backs = min(-c[1] for c in corners) - 0.05, max(-c[1] for c in corners) + 0.05

    def at(self, across, up):
        return _between(_between(self.low, self.low2, across), _between(self.high, self.high2, across), up)

    def ray(self, back, middle, angle):
        """Where a line from the middle of a section meets the sheet: (across, up, distance)."""
        start, way = (0.0, -back, middle), (math.sin(angle), 0.0, math.cos(angle))
        across, up, far = 0.5, 0.5, 1.0
        for _ in range(12):
            miss = _minus(self.at(across, up), [s + w * far for s, w in zip(start, way)])
            side = _between(_minus(self.low2, self.low), _minus(self.high2, self.high), up)
            rise = _between(_minus(self.high, self.low), _minus(self.high2, self.low2), across)
            back_way = [-w for w in way]
            size = _det(side, rise, back_way)
            if abs(size) < 1e-9:
                return None
            change = (_det(miss, rise, back_way) / size, _det(side, miss, back_way) / size,
                      _det(side, rise, miss) / size)
            across, up, far = across - change[0], up - change[1], far - change[2]
            if math.hypot(*change) < 1e-6:
                return (across, up, far) if far > 0 else None
        return None


FLATS = (Flat(FRONT_PANE), Flat(SIDE_PANE))


# The wiper of the right front pane. Its pivot, and where its blade lies when parked (on the frame under the pane,
# these shares of the way from the pane's low inner corner to its low outer one), were measured through the solved
# cameras of photos 005 and 015.
PIVOT = (0.407, -1.431, 0.008)
PARKED = (0.51, 0.95)
BELOW = 0.02   # metres from the glass's edge to the parked blade, on the frame
LIFT = 0.018   # from the skin to the blade's back; its rubber reaches 19 mm under that
SWEEP = 62.0   # degrees, estimate: up to beside the middle post


def parked_wiper():
    """The direction the wiper turns round (the pane's way out), and its parked blade's joint and tip. The blade
    lies in the pane's own plane, so that it stays on it through the sweep."""
    low, high, outer = FLATS[0].low, FLATS[0].high, FLATS[0].low2
    rise, edge = _minus(high, low), _minus(outer, low)
    out = _unit(_cross(rise, edge))
    out = out if out[1] > 0 else [-o for o in out]
    up = _unit(_cross(out, edge))
    up = up if up[2] > 0 else [-o for o in up]
    joint, tip = ([p - u * BELOW + o * LIFT for p, u, o in zip(_between(low, outer, share), up, out)]
                  for share in PARKED)
    return out, joint, tip


def _on_a_pane(back, angle, fitted):
    """The change at a place inside a pane, where its sheet rules; None outside the panes."""
    if angle > 1.7:
        return None
    for flat in FLATS:
        if not flat.backs[0] < back < flat.backs[1]:
            continue
        met = flat.ray(back, fitted(back), angle)
        if met and 0 <= met[0] <= 1 and 0 <= met[1] <= 1:
            return met[2] - fitted(back, angle)
    return None


@functools.lru_cache(maxsize=None)
def _fill(fitted):
    """The change on the grid: the panes' own inside them, none at the edges, and between them the values for which
    the sum of the squares of the bending (and, weakly, of the change itself) is least. Solved by conjugate
    gradients."""
    rows, columns = round((AFT - FRONT) / STEP) + 1, round(DOWN / TURN) + 1
    value, free = [0.0] * (rows * columns), []
    for i in range(rows):
        for j in range(columns):
            if 2 <= i <= rows - 3 and j <= columns - 3:
                given = _on_a_pane(FRONT + i * STEP, j * TURN, fitted)
                if given is None:
                    free.append(i * columns + j)
                else:
                    value[i * columns + j] = given
    along, round_ = STEP ** -2, (GIRTH * TURN) ** -2
    near = [(max(i - 1, 0) * columns + j, min(i + 1, rows - 1) * columns + j,
             i * columns + (j - 1 if j else 1), i * columns + min(j + 1, columns - 1))  # mirrored at the top
            for i in range(rows) for j in range(columns)]
    half = [0.5 if j == 0 else 1.0 for _ in range(rows) for j in range(columns)]  # the top row is one half's only
    spring = 4 / SOFT ** 4

    def slope(values):
        """Half the gradient of the sum, at the free places."""
        out = [spring * v * h for v, h in zip(values, half)]
        for c, (a, b, d, e) in enumerate(near):
            bend = half[c] * (along * (values[a] + values[b] - 2 * values[c])
                              + round_ * (values[d] + values[e] - 2 * values[c]))
            out[a] += along * bend
            out[b] += along * bend
            out[d] += round_ * bend
            out[e] += round_ * bend
            out[c] -= 2 * (along + round_) * bend
        return [out[c] for c in free]

    rest = [-one for one in slope(value)]
    way, size, full = rest[:], sum(one * one for one in rest), [0.0] * len(value)
    goal = size * 1e-10
    for _ in range(3000):
        if size <= goal:
            break
        for c, one in zip(free, way):
            full[c] = one
        turned = slope(full)
        share = size / sum(a * b for a, b in zip(way, turned))
        for c, one in zip(free, way):
            value[c] += share * one
        rest = [a - share * b for a, b in zip(rest, turned)]
        before, size = size, sum(one * one for one in rest)
        way = [a + size / before * b for a, b in zip(rest, way)]
    return tuple(tuple(value[i * columns:(i + 1) * columns]) for i in range(rows))


def _cubic(a, b, c, d, t):
    return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))


def drawn_in(back, angle, fitted):
    """How much the skin's distance from the middle of its section changes at a place, `angle` from the top (0 to
    pi). `fitted(back, angle)` gives that distance on the fitted shape and the height of the middle; without an angle,
    only the height."""
    x, y = (back - FRONT) / STEP, angle / TURN
    if not 0 <= x < (AFT - FRONT) / STEP or y >= DOWN / TURN - 1:
        return 0.0
    inside = _on_a_pane(back, angle, fitted)
    if inside is not None:
        return inside
    grid = _fill(fitted)
    i, j = int(x), int(y)
    rows, columns = len(grid), len(grid[0])
    across = [_cubic(*(grid[min(max(i + di, 0), rows - 1)][min(abs(j + dj), columns - 1)] for di in (-1, 0, 1, 2)),
                     x - i) for dj in (-1, 0, 1, 2)]
    return _cubic(*across, y - j)
