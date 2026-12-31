"""The surface of the cockpit's lining, a hand's breadth inside the body's skin.

A place on it is (back, round) as in body/surface.py: metres behind the nose and the way round from the top. The belt
of moulded panels round the windows stands further in than the walls below and the roof above; its lower lip runs from
the end of the glareshield past the side window. The lip was measured in photos 031 and 035 through the cameras that
the panels part solved; the wall of 60 mm is an estimate that puts the main panel's round ends where the photos have
them.
"""
import functools

import numpy as np
from mathutils import Vector

from blender.body import openings, surface

ROUND_METRES = 3.6      # half the way round: makes the flat net about true to scale
WALL = 0.060
BELT = 0.045            # how much further in the belt of window panels stands
SHELF = 0.050           # how much further still its lip stands in front, over the main panel's ends (photo 035)
REAR = 3.56             # the lining runs a little past the front wall of the cabin (plan drawing in the crew manual)
FRONT = 1.08
EDGE, EASY = 0.021, 0.060   # metres from a pane where the lining begins to leave the skin's folds, and how far it spans
NET = 0.008             # metres from place to place on the net for that
COVER, COVER_WIDE = 0.074, 0.044   # hides the frame that the body has round a pane: 50 mm deep, 42 mm wide
# the lower lip of the belt and the edge where it meets the roof, right side: photo 035, 031, 032
LIP = ((0.500, -1.560, 0.030), (0.553, -1.618, 0.004), (0.650, -1.690, -0.040), (0.757, -1.874, -0.013),
       (0.818, -2.068, 0.024), (0.905, -2.250, 0.018), (1.000, -2.500, -0.020), (1.080, -2.900, -0.040))
ROOF_EDGE = ((0.090, -1.850, 0.480), (0.352, -2.113, 0.555), (0.503, -2.351, 0.570), (0.591, -2.564, 0.590),
             (0.690, -2.900, 0.600))


# front half of the overhead panel, right side, from the panels part's layout: the lining makes room for it
OVERHEAD = np.array(((0.0, -2.003), (0.172, -2.003), (0.328, -2.135), (0.328, -2.463)))


def _beside_overhead(spot):
    """How far a place on the roof is outside the overhead panel's edge, seen from below; 0 behind the panel."""
    here, outside, best = np.array((abs(spot.x), spot.y)), False, np.inf
    for a, b in zip(OVERHEAD, OVERHEAD[1:]):
        way = b - a
        outside |= bool((here - a) @ (-way[1], way[0]) > 0)
        best = min(best, np.hypot(*(here - a - way * np.clip((here - a) @ way / (way @ way), 0, 1))))
    return best if outside else 0.0


PANES = {name: np.array([surface.place(*spot) for spot in openings.pane(name, 1)]) for name in ("FRONT", "SIDE")}


def beside_pane(back, around, name="FRONT"):
    """How far a place on the skin is from the edge of the front pane, or the side one, on its side."""
    here, pane = np.array(surface.place(back, abs(around))), PANES[name]
    way = np.roll(pane, -1, 0) - pane
    share = np.clip(((here - pane) * way).sum(1) / (way * way).sum(1), 0, 1)
    return float(np.linalg.norm(pane + way * share[:, None] - here, axis=1).min())


@functools.lru_cache(maxsize=None)
def _spanned():
    """The body's skin on a net of places with every fold evened out over EASY metres: (points, ways out)."""
    backs, rounds = (np.arange(*ends, NET) for ends in ((FRONT - 0.2, REAR + 0.2), (-0.2, 0.75 * ROUND_METRES)))
    net = np.array([[surface.place(back, around / ROUND_METRES) for around in rounds] for back in backs])
    bell = np.exp(-(np.arange(-12, 13) * NET / EASY * 2) ** 2)
    bell /= bell.sum()
    for axis in (0, 1):
        full = np.pad(net, [(12, 12) if one == axis else (0, 0) for one in range(3)], "edge")
        net = np.apply_along_axis(np.convolve, axis, full, bell, "valid")
    ways = np.cross(np.gradient(net, axis=0), np.gradient(net, axis=1))
    ways /= np.linalg.norm(ways, axis=2)[..., None]
    middle = len(backs) // 2, len(rounds) // 2
    out = np.array(surface.facing(backs[middle[0]], rounds[middle[1]] / ROUND_METRES))
    return net, ways * np.sign(ways[middle] @ out)


@functools.lru_cache(maxsize=None)
def skin(back, around):
    """The body's skin and its way out, without the folds that run from the corners of the panes over its flats: a
    moulded panel spans them. At the panes, where the reveals begin, it is the skin itself."""
    here, out = surface.place(back, around), surface.facing(back, around)
    i, j = (back - FRONT + 0.2) / NET, (abs(around) * ROUND_METRES + 0.2) / NET
    net, ways = _spanned()
    much = _ramp(min(beside_pane(back, around, name) for name in PANES), EDGE, EDGE + EASY)
    if not (much > 0 and 13 < i < len(net) - 14 and j < len(net[0]) - 14):
        return here, out
    low, left, a, b = int(i), int(j), i % 1, j % 1
    spots = [sum(table[low + m, left + n] * (a if m else 1 - a) * (b if n else 1 - b) for m in (0, 1) for n in (0, 1))
             for table in (net, ways)]
    place, way = (Vector((one[0] * (1 if around >= 0 else -1), one[1], one[2])) for one in spots)
    return here.lerp(place, much), out.lerp(way, much).normalized()


def recess(back, around):
    """The depth that leaves room for the overhead panel: shallow at its edge."""
    spot = surface.place(back, around) + inward(back, around) * 0.040
    return 0.032 + 0.3 * _beside_overhead(spot) + 0.5 * max(0.0, back - 2.45)


def _line(points):
    """(back, round) of an edge given in space, sorted by the distance behind the nose: a smooth curve near the points,
    straight on at both ends, since every bend in it would show as a fold in the moulded panels."""
    backs, rounds = np.array(sorted(surface.sheet(Vector(point)) for point in points)).T
    fine = np.arange(backs[0] - 0.36, backs[-1] + 0.36, 0.01)
    inner = np.interp(fine, backs, rounds)
    first, last = (rounds[1] - rounds[0]) / (backs[1] - backs[0]), (rounds[-1] - rounds[-2]) / (backs[-1] - backs[-2])
    inner += np.minimum(fine - backs[0], 0) * first + np.maximum(fine - backs[-1], 0) * last
    bell = np.exp(-(np.arange(-24, 25) / 10.0) ** 2)
    keep = slice(24, len(fine) - 24)
    return fine[keep], np.convolve(inner, bell / bell.sum(), "same")[keep]


_LIP, _ROOF = _line(LIP), _line(ROOF_EDGE)


def lip(back):
    """|round| of the belt's lower lip."""
    return float(np.interp(back, *_LIP))


def roof_edge(back):
    """|round| of the edge between the belt and the roof."""
    return float(np.interp(back, *_ROOF))


def _ramp(value, low, high):
    """0 below `low`, 1 above `high`, without a bend on the way."""
    share = min(1.0, max(0.0, (value - low) / (high - low)))
    return share * share * (3 - 2 * share)


def _least(one, other, soft=0.012):
    """The smaller of both, with a round valley where they are alike."""
    near = max(soft - abs(one - other), 0.0) / soft
    return min(one, other) - near * near * soft / 4


def depth(back, around):
    """How far the lining lies inside the skin."""
    below = (lip(back) - abs(around)) * ROUND_METRES
    above = (abs(around) - roof_edge(back)) * ROUND_METRES
    fade = 1.0 - 0.75 * _ramp(back, 2.15, 3.05)
    lower = np.sin(np.pi / 2 * np.clip(below / 0.012, 0, 1))
    upper = 0.35 + 0.65 * _ramp(above, -0.055, 0.005)
    shelf = (1 - _ramp(back, 2.00, 2.55)) * lower * (1 - np.clip(below / 0.13, 0, 1)) ** 2
    deep = WALL + float(BELT * fade * lower * upper + SHELF * shelf)
    room = recess(back, around)
    if room < COVER:
        room += (COVER - room) * (1 - _ramp(beside_pane(back, around), COVER_WIDE, COVER_WIDE + 0.014))
    return _least(deep, room)


@functools.lru_cache(maxsize=None)
def inward(back, around):
    """The way into the room at a place: towards the pilots' heads, so that edges round the windows, seen from
    there, neither gape nor close up. As long as it takes to get one metre away from the skin."""
    here, out = skin(back, around)
    goal = Vector((here.x * 0.25, min(-back, -2.75), max(-0.45, min(here.z, 0.05))))
    way = (goal - here).normalized()
    return way / max(0.60, -way.dot(out))


def point(back, around, deep=None):
    """A point of the lining, or one at another depth inside the skin."""
    return skin(back, around)[0] + inward(back, around) * (depth(back, around) if deep is None else deep)


def under(spot):
    """Where on the sheet the lining is that lies at a point of the room, or straight outwards from it."""
    spot, place = Vector(spot), surface.sheet(Vector(spot))
    for _ in range(3):
        place = surface.sheet(spot - inward(*place) * depth(*place))
    return place


def near(spot, deep=None):
    """The point of the lining near a point of the room, and the direction into the room there."""
    back, around = under(spot)
    here = point(back, around, deep)
    step = 0.004
    ahead = point(back + step, around, deep) - point(back - step, around, deep)
    along = point(back, around + step, deep) - point(back, around - step, deep)
    out = ahead.cross(along).normalized()
    if out.dot(inward(back, around)) < 0:
        out = -out
    return here, out


def at_height(back, z, side):
    """|round| signed where the lining is at a height on one side."""
    low, high = 0.0, 1.0
    for _ in range(30):
        half = (low + high) / 2
        low, high = (half, high) if point(back, side * half).z > z else (low, half)
    return side * (low + high) / 2


def inside(spot):
    """How far a point of the room lies inside the skin."""
    spot = Vector(spot)
    place = surface.sheet(spot)
    return (surface.place(*place) - spot).dot(surface.facing(*place))


def half_width(y, z, deep=0.055):
    """How wide something flat may be, from the middle, at a place in the length and a height."""
    low, high = 0.0, 1.4
    for _ in range(18):
        half = (low + high) / 2
        low, high = (half, high) if inside((half, y, z)) > deep else (low, half)
    return low
