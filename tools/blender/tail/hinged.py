"""A hinge line and the fixed part ahead of it: its lip, cove and hinge brackets. The nose of the moving part is a
circle round the hinge, so the gap stays the same as it turns."""
import math

LIP = 0.9        # the fixed skin ends this part of the nose's radius ahead of the hinge
ROOM = 0.018     # between nose and cove
SKIN = 0.005     # thickness of the lip's edge
ARC = 5          # faces on a quarter of the nose


class Hinge:
    """A straight hinge line behind the edge of the fixed skin, given by two points of that edge."""

    def __init__(self, half, gap, lip=LIP):
        self.half, self.lip = half, lip
        (x0, s0), (x1, s1) = gap
        long = math.hypot(x1 - x0, s1 - s0)
        self.aft = ((s1 - s0) / long, (x0 - x1) / long)
        self.ends = []
        for x, s in gap:
            radius = 0.0
            for _ in range(20):
                radius = half(x + lip * radius * self.aft[0], s + lip * radius * self.aft[1])
            self.ends.append((x + lip * radius * self.aft[0], s + lip * radius * self.aft[1]))

    def at(self, height, behind=0.0):
        """The point at a height on the hinge line, or on a line beside it."""
        (x0, s0), (x1, s1) = self.ends
        x0, x1 = x0 + behind * self.aft[0], x1 + behind * self.aft[0]
        s0, s1 = s0 + behind * self.aft[1], s1 + behind * self.aft[1]
        return x0 + (x1 - x0) * (height - s0) / (s1 - s0), height

    def beside(self, spot, behind):
        return spot[0] + behind * self.aft[0], spot[1] + behind * self.aft[1]

    def radius(self, spot):
        return self.half(*spot)

    def edge(self, spot):
        """The edge of the fixed skin belonging to a place on the hinge."""
        return self.beside(spot, -self.lip * self.radius(spot))

    def from_edge(self, height):
        """The place on the hinge whose skin edge is at a height."""
        s = height
        for _ in range(20):
            s += height - self.edge(self.at(s))[1]
        return self.at(s)

    def nose(self, spot, side):
        """The nose's quarter circle from its front to the skin."""
        size = self.radius(spot)
        turns = [math.pi / 2 * k / ARC for k in range(ARC + 1)]
        return [(*self.beside(spot, -size * math.cos(turn)), side * size * math.sin(turn)) for turn in turns]

    def outward(self, middle):
        """The direction from the hinge to a point of the nose."""
        x, s = self.at(middle[1])
        ahead = (middle[0] - x) * self.aft[0]
        return ahead * self.aft[0], ahead * self.aft[1], middle[2]

    def cove(self, spot, side):
        """The fixed part behind its skin edge: the lip, and the wall ahead of the nose."""
        size, (x, s) = self.radius(spot), self.edge(spot)
        wide = self.half(x, s)
        wall = -(size + ROOM)
        deep = self.beside(spot, wall)
        return [(x, s, side * wide), (x, s, side * (wide - SKIN)), (*deep, side * (wide - SKIN) * 0.97), (*deep, 0.0)]


def line(half, one, other, parts, side):
    """Points of the skin on a straight line of the flat view."""
    spots = [(one[0] + (other[0] - one[0]) * k / parts, one[1] + (other[1] - one[1]) * k / parts)
             for k in range(parts + 1)]
    return [(x, s, side * half(x, s)) for x, s in spots]


def hollow(hinge, spot, end, parts=4):
    """An arc round the hinge from the skin at `end` on one side to the other: the end of a bracket or of its notch."""
    behind = (end[0] - spot[0]) * hinge.aft[0] + (end[1] - spot[1]) * hinge.aft[1]
    wide = hinge.half(*end)
    size, slip = math.hypot(behind, wide), (end[0] - behind * hinge.aft[0], end[1] - behind * hinge.aft[1])
    turns = [math.asin(wide / size) * (1 - k / parts) for k in range(2 * parts + 1)]
    return [(*hinge.beside(slip, size * math.cos(turn)), size * math.sin(turn)) for turn in turns]


def fixed_edge(shell, hinge, rows, brackets, inside="PAINT_GREY"):
    """Lip, cove and hinge brackets of the fixed part. `rows` are (place on the hinge, rear end of a bracket or None);
    `brackets` holds the numbers of the rows below each bracket."""
    aft = (*hinge.aft, 0.0)
    for i in range(len(rows) - 1):
        pair = rows[i:i + 2]
        if i in brackets:
            for side in (1, -1):
                skins = [line(hinge.half, hinge.edge(spot), end, 3, side) for spot, end in pair]
                shell.patch(skins, (0, 0, side))
            shell.patch([hollow(hinge, spot, end) for spot, end in pair], aft)
            continue
        for side in (1, -1):
            coves = [hinge.cove(spot, side) for spot, _ in pair]
            shell.patch([cove[:2] for cove in coves], aft, side=side)
            shell.patch([cove[1:3] for cove in coves], (0, 0, -side), inside, side)
            shell.patch([cove[2:] for cove in coves], aft, inside, side)
    for i in sorted(brackets):
        for number, facing in ((i, -1), (i + 1, 1)):
            if (number if facing > 0 else i - 1) in brackets:
                continue
            spot, end = rows[number]
            shell.bridge([*hinge.cove(spot, 1)[2:1:-1], *line(hinge.half, hinge.edge(spot), end, 3, 1)],
                         (0, facing, 0))
            half_round = hollow(hinge, spot, end)
            shell.patch([half_round, [(end[0], end[1], point[2]) for point in half_round]], (0, facing, 0))


def open_end(shell, hinge, spot, skin, facing):
    """The end of the fixed part where the moving part runs on past it: a rib up to the cove, and the ends of the lips.
    `skin` holds points of the upper side on the way to the edge."""
    edge, inner, deep, _ = hinge.cove(spot, 1)
    over = (*deep[:2], hinge.half(*deep[:2]))
    shell.bridge([*skin, over], facing)
    for side in (1, -1):
        shell.patch([[(x, s, side * up) for x, s, up in pair] for pair in ((edge, over), (inner, deep))], facing)
