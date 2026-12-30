"""The wing's outside shape: where any place of the skin lies. Other parts (nacelles, wing fairing) import it.

    surface(x, share, upper) -> (x, y, z) in the aircraft's axes in Blender
    share_at(x, back)        -> the share of the chord that lies `back` metres behind the nose

x runs to the right wing tip (the left wing is negative), share from 0 at the leading edge to 1 at the trailing edge.

Planform: drawing B06 (.local/parts/drawings), its chords made 3 % longer. That gives the certified area of 40.0 m2 and
mean chord of 2.037 m, 7.878 m behind the nose, and puts the spars (16 % and 60 %) on frames 23 and 25, which hold it.
Section: no coordinates of the real one are published. This is our own rear-loaded shape in the manner of Dornier's
TNT wing: blunt nose, flat top, a hollow underside near the trailing edge; 17.3 % thick in the middle, 13 % outside.
"""
import math

HALF_SPAN = 10.488     # type certificate: span 20.976 m
STRAIGHT = 4.127       # the leading edge is straight across up to here (B06)
TRAILING_BREAK = 3.518  # the trailing edge is straight across up to here (B06)
TIP_JOINT = 9.265      # the raked tip starts here (B06; joint seen in photo 090)
FRONT = 7.69           # leading edge of the middle, behind the nose (B06): the mean chord then starts at 7.87 m
CHORD = 2.312          # of the middle: B06 draws 2.24 m, which makes the area 3 % too small
SWEEP = 0.1181         # leading edge outside: metres back per metre out, 6.7 degrees (B06; the training manual has 7.1)
REAR_SWEEP = 0.0560    # trailing edge outside: metres forward per metre out (B06, and the tip in photos)
THICK, THICK_TIP = 0.173, 0.13  # training manual, second-hand
TURN, TURN_TIP = 1.5, -0.5      # incidence in degrees, the same source
TURN_AT = 0.38         # the share of the chord that stays at the reference height while the section turns
HEIGHT = 1.120         # of that line in the middle: the top meets the body's "wing fairing top"
HEIGHT_TIP = 1.012     # and at the tip: photos 006, 008, 009, 015 and 023 (the "wing tip" of airframe-shape.json)
GLOVE = (0.93, 1.68, 0.21)  # the root's nose runs forward: from, to (x), how far at the body (B06; photos 090, 101)
# The raked tip's front edge: (x, behind the nose), B06's line moved with the leading edge
TIP_FRONT = ((9.265, 8.297), (9.338, 8.312), (9.42, 8.345), (9.50, 8.41), (9.62, 8.53), (9.80, 8.70), (10.00, 8.90),
             (10.20, 9.10), (10.36, 9.265), (10.43, 9.365), (10.47, 9.46), (10.488, 9.53))
# Weights of the section's curves (class function times Bernstein polynomials), before the thickness is set
TOP = (0.285, 0.195, 0.225, 0.215, 0.215, 0.245)
BOTTOM = (-0.200, -0.170, -0.225, -0.130, -0.075, 0.105)
BLUNT = 0.0022         # half the trailing edge's thickness, as a share of the chord


def _weights(weights, share):
    """The section's height for a set of weights, as a share of the chord."""
    grade = len(weights) - 1
    total = sum(weight * math.comb(grade, i) * share ** i * (1 - share) ** (grade - i)
                for i, weight in enumerate(weights))
    return math.sqrt(share) * (1 - share) * total


THICKEST = max(_weights(TOP, i / 200) - _weights(BOTTOM, i / 200) for i in range(201))


def _between(line, at):
    """A value from a smooth curve through (place, value) pairs, which starts at the leading edge's sweep."""
    slopes = [(b[1] - a[1]) / (b[0] - a[0]) for a, b in zip(line, line[1:])]
    bends = [SWEEP, *(2 * a * b / (a + b) for a, b in zip(slopes, slopes[1:])), slopes[-1]]
    for (one, low), (other, high), start, end in zip(line, line[1:], bends, bends[1:]):
        if at <= other:
            wide = other - one
            t = (at - one) / wide
            return ((1 + 2 * t) * (1 - t) ** 2 * low + t * (1 - t) ** 2 * wide * start
                    + t * t * (3 - 2 * t) * high + t * t * (t - 1) * wide * end)
    return line[-1][1]


def leading(x):
    """The leading edge behind the nose, without the root's glove."""
    out = abs(x)
    if out > TIP_JOINT:
        return _between(TIP_FRONT, out)
    return FRONT + SWEEP * max(0.0, out - STRAIGHT)


def trailing(x):
    """The trailing edge behind the nose."""
    return FRONT + CHORD - REAR_SWEEP * max(0.0, abs(x) - TRAILING_BREAK)


def outward(x):
    """How far out on the tapered part: 0 where it starts, 1 at the tip joint and more on the tip."""
    return max(0.0, abs(x) - STRAIGHT) / (TIP_JOINT - STRAIGHT)


def thickness(x):
    """The section's greatest thickness as a share of its chord."""
    return THICK + (THICK_TIP - THICK) * min(1.0, outward(x))


def section(x, share, upper):
    """The height over the chord line as a share of the chord."""
    share = min(1.0, max(0.0, share))
    height = _weights(TOP if upper else BOTTOM, share) * thickness(x) / THICKEST
    return height + (BLUNT if upper else -BLUNT) * share


def place(x, share, height):
    """A point given by its share of the chord and its height over the chord line in metres."""
    out = abs(x)
    front, back = leading(x), trailing(x)
    unraked = FRONT + SWEEP * max(0.0, out - STRAIGHT)  # so that the raked tip lies in the wing's plane
    axis = unraked + TURN_AT * (back - unraked)
    behind = front + share * (back - front) - axis
    turn = math.radians(TURN + (TURN_TIP - TURN) * min(1.0, outward(x)))
    up = HEIGHT + (HEIGHT_TIP - HEIGHT) * out / HALF_SPAN - behind * math.sin(turn) + height * math.cos(turn)
    away = axis + behind * math.cos(turn) + height * math.sin(turn)
    if out < GLOVE[1] and share < 0.3:
        reach = min(1.0, (GLOVE[1] - out) / (GLOVE[1] - GLOVE[0]))
        away -= GLOVE[2] * reach * (1 - share / 0.3) ** 2
    return x, -away, up


def surface(x, share, upper=True):
    """The point of the wing's skin at a distance x from the middle plane and a share of the chord there."""
    return place(x, share, section(x, share, upper) * (trailing(x) - leading(x)))


def share_at(x, back):
    """The share of the chord that lies this far behind the nose, on the chord line."""
    return (back - leading(x)) / (trailing(x) - leading(x))


def facing(x, share, upper=True):
    """The direction straight out of the skin, of length 1."""
    step, side = 1e-4, 1e-3
    low, high = max(0.0, share - step), min(1.0, share + step)
    along = [b - a for a, b in zip(surface(x, low, upper), surface(x, high, upper))]
    across = [b - a for a, b in zip(surface(x - side, share, upper), surface(x + side, share, upper))]
    out = (across[1] * along[2] - across[2] * along[1], across[2] * along[0] - across[0] * along[2],
           across[0] * along[1] - across[1] * along[0])
    size = math.hypot(*out) * (-1 if upper else 1)
    return tuple(part / size for part in out)


def area_and_mean_chord(steps=4000):
    """Wing area, mean aerodynamic chord and where that chord starts behind the nose: a check on the planform."""
    area = square = moment = 0.0
    for i in range(steps):
        x = HALF_SPAN * (i + 0.5) / steps
        chord = trailing(x) - leading(x)
        area += 2 * chord * HALF_SPAN / steps
        square += 2 * chord ** 2 * HALF_SPAN / steps
        moment += 2 * chord * leading(x) * HALF_SPAN / steps
    return area, square / area, moment / area
