"""Where the wing is cut: the places of its moving surfaces, and the points on both sides of a cut.

All places are for the right wing: `x` to the right, `back` behind the nose, in metres. The drawing is B06 of
.local/parts/drawings/findings.md; photos are in .local/photos/big.
"""
import math

from blender.wing import shape

FLAP = (0.94, 6.82)          # B06, "Flap"
FLAP_SPLIT = 3.634           # B06: the line across the flap behind the nacelle
FLAP_NOSE = 9.238            # the flap's nose, hidden in the wing: the lower gap at 66 % of the chord in photo 090
SHROUD_END = 9.514           # B06: the flap's line seen from above, which is the spoilers' trailing edge
SKIN_END = 9.215             # the fixed skin's rear edge above and below the flap (photo 090, 097)
COVE_WALL = 9.11             # the closing wall behind the rear spar (60 % of the chord, 9.08)
SUPPORTS = (1.65, 5.62, 6.46)  # ribs 5 (ASB-328-57-037), 15 and 17 (measured in photo 043); rib 10 is at the nacelle
SPOILERS = {"INNER": (0.955, 3.205), "OUTER": (3.215, 5.560), "ROLL": (5.570, 6.810)}  # photos 042, 043 and 097
AILERON = (6.82, 9.97)       # B06
AILERON_HINGE = 9.325        # B06
TAB = (6.82, 8.40)           # B06
TAB_HINGE = 9.636            # B06: 9.63
GAP = 0.004                  # half the gap between the ends of two surfaces


def share_for(x, back, upper):
    """The share of the chord at which the skin itself lies this far behind the nose."""
    share = shape.share_at(x, back)
    chord = shape.trailing(x) - shape.leading(x)
    for _ in range(4):
        share += (back + shape.surface(x, share, upper)[1]) / chord
    return share


def on(x, back, upper, depth=0.0):
    """A point of the skin this far behind the nose, or `depth` metres under it."""
    place = shape.surface(x, share_for(x, back, upper), upper)
    return x, -back, place[2] + (-depth if upper else depth)


def spread(one, other, count, power=1.0):
    """`count` + 1 numbers from one to the other, closer together at the start when the power is above 1."""
    return [one + (other - one) * (i / count) ** power for i in range(count + 1)]


class Hinge:
    """A cut across the skin along a straight hinge line, with a round nose on the moving part and a hollow in front."""

    def __init__(self, back, inner, outer, clearance=0.16):
        self.back, self.ends, self.clearance = back, (inner, outer), clearance
        self.heights = [(on(x, back, True)[2] + on(x, back, False)[2]) / 2 for x in (inner, outer)]

    def height(self, x):
        """The hinge line's height."""
        inner, outer = self.ends
        return self.heights[0] + (self.heights[1] - self.heights[0]) * (x - inner) / (outer - inner)

    def point(self, x):
        return x, -self.back, self.height(x)

    def axis(self, side):
        """The hinge line's direction, always towards the right: turning about it moves a trailing edge down."""
        one, other = self.point(self.ends[0]), self.point(self.ends[1])
        along = [b - a for a, b in zip(one, other)]
        size = math.hypot(*along)
        return along[0] / size, side * along[1] / size, side * along[2] / size

    def radius(self, x, turn):
        """The nose's radius at an angle from the top (0) round the front to the bottom (180 degrees)."""
        top = on(x, self.back, True)[2] - self.height(x)
        bottom = self.height(x) - on(x, self.back, False)[2]
        return top + (bottom - top) * turn / 180

    def nose(self, x, steps=8):
        """The moving part's front, from its upper to its lower skin at the hinge line."""
        return [self._round(x, turn, 1.0) for turn in spread(0, 180, steps)]

    def edge(self, x):
        """Where the skin in front of the cut ends."""
        return self.back - 0.65 * self.radius(x, 90)

    def cove(self, x, steps=6):
        """The hollow in front of the nose, from the upper to the lower skin's edge: a lip, a round wall, a lip."""
        lip, back = 0.09 * self.radius(x, 90), self.edge(x)
        wall = [self._round(x, turn, 1 + self.clearance) for turn in spread(50, 130, steps)]
        return [on(x, back, True), on(x, back, True, lip), *wall, on(x, back, False, lip), on(x, back, False)]

    def _round(self, x, turn, share):
        far, turn = self.radius(x, turn) * share, math.radians(turn)
        return x, -self.back + far * math.sin(turn), self.height(x) + far * math.cos(turn)


AILERON_CUT = Hinge(AILERON_HINGE, *AILERON)
TAB_CUT = Hinge(TAB_HINGE, *TAB, clearance=0.22)
