"""A moving surface with its round nose, the notches for the hinge brackets, a horn, and room for its own tab."""
from blender.tail.hinged import hollow, line
from blender.tail.shape import rounded


class Moving:
    """A control surface. Its rows are (place on the hinge, notch line, tab line, rear edge), from one end to the other.
    `notches` and `tabs` hold the numbers of the rows below a bracket's notch or beside a tab; from row `horn` on the
    surface reaches forward to front(row number), with a boot on its first `black` points."""

    def __init__(self, shell, hinge, rows, notches=(), tabs=(), horn=None, front=None, middle=6, rear=3, black=5):
        self.shell, self.hinge, self.rows, self.notches, self.tabs = shell, hinge, rows, set(notches), set(tabs)
        self.horn, self.front = horn, front
        self.middle, self.rear, self.black = middle, rear, black

    def is_horn(self, i):
        return self.horn is not None and i >= self.horn

    def fore(self, i, side):
        """A row's points from the front to the skin over the hinge."""
        spot = self.rows[i][0]
        if not self.is_horn(i):
            return self.hinge.nose(spot, side)
        start, points = self.front(i), []
        long = spot[0] - start[0]
        for share in (0.0, 0.004, 0.018, 0.045, 0.09, 0.16, 0.30, 0.45, 0.72, 1.0):
            x, s = start[0] + long * share, start[1] + (spot[1] - start[1]) * share
            points.append((x, s, side * self.hinge.half(x, s) * rounded(long * share, 0.045)))
        return points

    def skin(self, i, side):
        """The three parts of a row behind the hinge: to the notch line, to the tab line, to the rear edge."""
        half, (spot, notch, tab, rear) = self.hinge.half, self.rows[i]
        return (line(half, spot, notch, 2, side), line(half, notch, tab, self.middle, side),
                line(half, tab, rear, self.rear, side))

    def build(self):
        shell, aft = self.shell, (*self.hinge.aft, 0.0)
        for i in range(len(self.rows) - 1):
            for side in (1, -1):
                parts = list(zip(self.skin(i, side), self.skin(i + 1, side)))
                if i not in self.notches:
                    self.nose(i, side)
                    shell.patch(parts[0], (0, 0, side))
                shell.patch(parts[1], (0, 0, side))
                if i not in self.tabs:
                    shell.patch(parts[2], (0, 0, side))
            if i in self.notches:
                shell.patch([hollow(self.hinge, row[0], row[1]) for row in self.rows[i:i + 2]], [-v for v in aft])
            if i not in self.tabs:
                rears = [row[3] for row in self.rows[i:i + 2]]
                shell.patch([[(*rear, up * self.hinge.half(*rear)) for up in (1, -1)] for rear in rears], aft)
        self.ends()

    def nose(self, i, side):
        if not self.is_horn(i):
            noses = [self.hinge.nose(self.rows[k][0], side) for k in (i, i + 1)]
            self.shell.patch(noses, self.hinge.outward, side=side)
            return
        rows = [self.fore(k, side) for k in (i, i + 1)]
        ahead = (-1.0, 0.0, side * 0.6)
        self.shell.patch([row[:self.black] for row in rows], ahead, "DEICE_BOOT", side)
        self.shell.patch([row[self.black - 1:] for row in rows], (0, 0, side), side=side)

    def ends(self):
        """The flat walls at both ends, beside the notches and the tabs, and under the horn."""
        last = len(self.rows) - 1
        for number, facing in ((0, -1), (last, 1)):
            near = 0 if number == 0 else last - 1
            parts = self.skin(number, 1)
            keep = parts[:2] if near in self.tabs else parts
            self.shell.bridge(self.fore(number, 1), (0, facing, 0))
            for part in keep:
                self.shell.bridge(part, (0, facing, 0))
        for i in range(1, last):
            for holes, fore in ((self.notches, True), (self.tabs, False)):
                if (i in holes) != (i - 1 in holes):
                    facing = (0, 1 if i in holes else -1, 0)
                    self.wall(i, fore, facing)
        if self.horn is not None:
            self.shell.bridge(self.fore(self.horn, 1), (0, -1, 0))

    def wall(self, i, fore, facing):
        parts = self.skin(i, 1)
        if not fore:
            self.shell.bridge(parts[2], facing)
            return
        self.shell.bridge(self.hinge.nose(self.rows[i][0], 1) + parts[0][1:], facing)
        spot, notch = self.rows[i][:2]
        arc = hollow(self.hinge, spot, notch)
        self.shell.patch([arc, [(notch[0], notch[1], point[2]) for point in arc]], [-v for v in facing])
