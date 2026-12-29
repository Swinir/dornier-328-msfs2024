"""Rivet rows, seams and lettering on the wing's skin.

The spars' places are from the training manual (16 % and 60 % of the chord), ribs 5, 15 and 17 from the service
bulletins and photo 043, the ribs between them spaced evenly. The seams are those of photos 090 and 097. The rows are
where such a wing has them; the photos are too coarse to show single rivets. The lettering is a guess."""
import math

import bpy

from blender import decals
from blender.wing import box, details, layout, shape
from blender.wing.layout import on, spread

FRONT_SPAR = 0.16
REAR_SPAR = 9.06          # behind the nose: it runs straight across, see the seam in photo 090
RIBS = [1.65 + 0.397 * i for i in range(3)] + [4.43 + 0.397 * i for i in range(4)] + [6.04, 6.46, 6.82, 7.22, 7.60,
                                                                                    8.00, 8.40, 8.82, 9.20]
TIP_JOINT = ((9.17, 8.42), (9.32, 8.55), (9.60, 8.83), (9.90, 9.14), (9.965, 9.25))  # photo 090
CENTRE = (0.93, 8.99)     # the seam round the fairing's panel over the wing's middle: photo 097
CIRCLES = ((0.72, 8.52), (4.60, 8.50), (6.70, 8.67), (7.49, 8.70))  # flush covers on the top: photos 005 and 097
CIRCLE_SIZE = (0.135, 0.12)
# Under the right wing right behind the boot: the lids over the refuelling coupling and, inboard of it, over its panel
# (operating manual, pages 64, 72 and 395: 8.16 to 8.25 across; the lids' sizes are estimates)
REFUEL = {"COUPLING": ((8.10, 8.30), (8.375, 8.555)), "PANEL": ((7.63, 7.97), (8.345, 8.545))}
REFUEL_ENDS = (7.60, 8.33)  # the spar's rivets leave out this stretch


class Rows:
    """Makes strips on one object and joins them into one."""

    def __init__(self, into, onto, side):
        self.into, self.onto, self.side = into, onto, side
        self.tree, self.made = decals.surface(onto), []

    def add(self, row, path, step=0.2):
        path = [(x * self.side, y, z) for x, y, z in path]
        name = "mark%d" % len(self.made)
        self.made.append(decals.strip(name, path, row, self.tree, self.into, step, self.parent()))

    def parent(self):
        return self.onto if self.onto.get("clip") else None

    def label(self, text, height, x, back, upper, up=(0, 1, 0)):
        place, out = on(x, back, upper), shape.facing(x, layout.share_for(x, back, upper), upper)
        letter = "L" if self.side < 0 else "R"
        name = "WING_LABEL_%s_%d_%s" % (text.split()[0], round(x * 100), letter)
        decals.label(name, text, height, (self.side * place[0], *place[1:]), (self.side * out[0], *out[1:]), up,
                     self.tree, self.into, parent=self.parent())

    def join(self, name):
        """One object instead of many; its rows are no longer needed far away."""
        with bpy.context.temp_override(active_object=self.made[0], selected_editable_objects=self.made):
            bpy.ops.object.join()
        self.made[0].name = self.made[0].data.name = name
        self.made[0]["detail"] = 1


def across(low, high, at, upper, step=0.35):
    """A path along the wing: `at` gives the place behind the nose for a place across."""
    count = max(1, round((high - low) / step))
    return [on(x, at(x), upper) for x in spread(low, high, count)]


def along(x, first, last, upper, count=10):
    return [on(x, back, upper) for back in spread(first, last, count)]


def spar(x):
    return shape.leading(x) + FRONT_SPAR * (shape.trailing(x) - shape.leading(x))


def skin(rows):
    """The fixed skin of one side."""
    for upper in (True, False):
        for low, high in ((1.0, 3.05), (4.10, 9.10)):
            for start, end in ((low, REFUEL_ENDS[0]), (REFUEL_ENDS[1], high)) if (
                    high > 9 and rows.side > 0 and not upper) else ((low, high),):
                rows.add("flush double", across(start, end, spar, upper))
            rows.add("sealant", across(low, high, lambda x: -shape.surface(x, box.boot_edge(x, upper), upper)[1]
                                       + 0.004, upper, 0.2))
        for low, high in ((1.0, 3.05), (4.10, 9.75)):
            rows.add("seam riveted" if low > 4 and not upper else "flush double",
                     across(low, high, lambda x: REAR_SPAR, upper))
        for x in RIBS:
            shares = [share for share in box.skin_shares(x, upper) if share > FRONT_SPAR + 0.015]
            rows.add("flush", [shape.surface(x, share, upper) for share in shares[:-1]])
        rows.add("seam riveted", [on(x, back, upper) for x, back in TIP_JOINT], 0.05)
        for x in details.SEAMS:
            rows.add("seam", [shape.surface(x, share, upper) for share in spread(0, box.boot_edge(x, upper), 7, 1.7)])
        rows.add("seam", along(9.968, 9.33, shape.trailing(9.968) - 0.01, upper, 4))
    rows.add("seam riveted", along(CENTRE[0], CENTRE[1], layout.SKIN_END - 0.01, True), 0.05)
    rows.add("seam riveted", across(0.25, CENTRE[0], lambda x: CENTRE[1], True))  # inwards the roof fairing
    for x, back in CIRCLES:
        rows.add("seam", round_path(x, back, CIRCLE_SIZE), 0.05)


def round_path(x, back, size, sides=20):
    return [on(x + size[0] * math.cos(math.tau * i / sides), back + size[1] * math.sin(math.tau * i / sides), True)
            for i in range(sides + 1)]


def moving(into, side, letter):
    """Rows on the flaps, spoilers and ailerons."""
    spans = {"FLAP_INNER": (0.97, 3.60), "FLAP_OUTER": (3.67, 6.79)}
    for name, (low, high) in spans.items():
        rows = Rows(into, bpy.data.objects["WING_%s_%s" % (name, letter)], side)
        rows.add("flush", across(low, high, lambda x: 9.60, True))
        rows.add("flush", across(low, high, lambda x: shape.trailing(x) - 0.05, True))
        rows.add("flush", across(low, high, lambda x: shape.trailing(x) - 0.05, False))
        rows.label("NO STEP", 0.025, (low + high) / 2, 9.72, True)
        rows.join("WING_ROWS_%s_%s" % (name, letter))
    for name, (low, high) in layout.SPOILERS.items():
        rows = Rows(into, bpy.data.objects["WING_SPOILER_%s_%s" % (name, letter)], side)
        for back in (9.262, 9.47):
            rows.add("flush", across(low + 0.03, high - 0.03, lambda x: back, True))
        rows.join("WING_ROWS_SPOILER_%s_%s" % (name, letter))
    rows = Rows(into, bpy.data.objects["WING_AILERON_" + letter], side)
    for upper in (True, False):
        rows.add("flush", across(6.86, 9.94, lambda x: 9.365, upper))
        rows.add("flush", across(8.44, 9.94, lambda x: shape.trailing(x) - 0.03, upper))
    rows.label("NO STEP", 0.025, 8.10, 9.48, True)
    rows.join("WING_ROWS_AILERON_" + letter)


def make(into):
    bpy.context.view_layer.update()
    fixed = bpy.data.objects["WING_FIXED"]
    for side, letter in ((-1, "L"), (1, "R")):
        rows = Rows(into, fixed, side)
        skin(rows)
        rows.label("FUEL", 0.022, details.CAP[0], details.CAP[1] + 0.13, True)
        if side > 0:
            refuel(rows)
        rows.join("WING_ROWS_FIXED_" + letter)
        moving(into, side, letter)


def refuel(rows):
    """The two closed lids of the pressure refuelling; no photo shows their lettering, so it is a guess."""
    for (left, right), (front, rear) in REFUEL.values():
        corners = [(left, front), (right, front), (right, rear), (left, rear), (left, front)]
        rows.add("seam", [on(x, back, False) for x, back in corners], 0.08)
        rows.add("fasteners", [on(x, rear - 0.025, False) for x in (left + 0.02, right - 0.02)])
    (left, right), (front, rear) = REFUEL["COUPLING"]
    rows.label("PRESSURE\nREFUELING", 0.014, (left + right) / 2, (front + rear) / 2 - 0.02, False)
    (left, right), (front, rear) = REFUEL["PANEL"]
    rows.label("REFUEL / DEFUEL\nCONTROL PANEL", 0.014, (left + right) / 2, (front + rear) / 2 - 0.02, False)
