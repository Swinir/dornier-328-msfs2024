"""The flat places of the nose: in photos 005, 009 and 015 every edge of the windscreen's panes is straight, while the
fitted shape bulges up to 40 mm between their corners. Here the skin is drawn in to a sheet stretched between each
pane's four corners, and runs back to the fitted shape within REACH around it. The corners stay where they are."""
import math

from mathutils import Matrix, Vector

# Corners as (x, y, z) on the skin, right side, where the lines of sight of photos 001, 005, 009, 013 and 015 meet it:
# front pane from its low inner corner over the top to the low outer one, the side pane from its low front corner
# over the top to the low rear one.
FRONT_PANE = ((0.060, -1.262, 0.085), (0.052, -1.755, 0.462), (0.595, -2.250, 0.492), (0.822, -1.982, 0.124))
SIDE_PANE = ((0.866, -2.062, 0.121), (0.630, -2.350, 0.500), (0.755, -2.870, 0.530), (1.105, -2.890, 0.026))
REACH = 0.42  # metres, estimate: no dent or brow shows round the panes in the photos


class Flat:
    """A sheet stretched between four corners: `across` runs from the first two corners to the last two, `up` from
    the low edge to the top one, both 0 to 1."""

    def __init__(self, corners, to_middle):
        self.low, self.high, self.high2, self.low2 = (Vector(corner) for corner in corners)
        self.to_middle = to_middle  # the front panes' flat reaches over the post between them

    def at(self, across, up):
        return (self.low.lerp(self.low2, across)).lerp(self.high.lerp(self.high2, across), up)

    def ray(self, back, middle, angle):
        """Where a line from the middle of a section meets the sheet: (across, up, distance)."""
        start, way = Vector((0, -back, middle)), Vector((math.sin(angle), 0, math.cos(angle)))
        across, up, far = 0.5, 0.5, 1.0
        for _ in range(12):
            miss = self.at(across, up) - (start + way * far)
            side = (self.low2 - self.low).lerp(self.high2 - self.high, up)
            rise = (self.high - self.low).lerp(self.high2 - self.low2, across)
            step = Matrix((side, rise, -way)).transposed()
            if abs(step.determinant()) < 1e-9:
                return None
            change = step.inverted() @ miss
            across, up, far = across - change[0], up - change[1], far - change[2]
            if change.length < 1e-5:  # Blender counts in single precision
                return (across, up, far) if far > 0 else None
        return None


FLATS = (Flat(FRONT_PANE, True), Flat(SIDE_PANE, False))


def drawn_in(back, angle, fitted):
    """How much the skin's distance from the middle of its section changes at a place. `fitted(back, angle)` gives that
    distance on the fitted shape and the height of the middle; without an angle, only the height."""
    if not 0.75 < back < 3.35 or angle > 1.9:
        return 0.0
    total, weights, most, middle = 0.0, 0.0, 0.0, fitted(back)
    for flat in FLATS:
        met = flat.ray(back, middle, angle)
        if met is None:
            continue
        across, up, far = met
        inner = min(max(across, 0.0), 1.0), min(max(up, 0.0), 1.0)
        edge = flat.at(*inner)
        away = (flat.at(max(across, 0.0) if flat.to_middle else across, up) - edge).length
        if away >= REACH:
            continue
        share = 1 - away / REACH
        share = share * share * (3 - 2 * share)
        if inner != (across, up):
            height = edge.z - fitted(-edge.y)
            change = math.hypot(edge.x, height) - fitted(-edge.y, math.atan2(edge.x, height))
        else:
            change = far - fitted(back, angle)
        weight = share / (away + 0.003) ** 2  # inside a pane its own flat rules
        total += weight * change
        weights += weight
        most = max(most, share)
    return most * total / weights if weights else 0.0
