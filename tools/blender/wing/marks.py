"""Rivet rows, seams and lettering on the wing's skin.

The spars' places are from the training manual (16 % and 60 % of the chord), ribs 5, 15 and 17 from the service
bulletins and photo 043, the ribs between them spaced evenly. The seams are those of photos 090 and 097. The rows are
where such a wing has them; the photos are too coarse to show single rivets. NO STEP is a
guess, the refuelling lid's lettering is read from photos."""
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
COVERS = ((0.72, 8.52), (4.60, 8.50), (6.70, 8.67), (7.49, 8.70))  # tank covers on the top: photos 005 and 097
# They have six sides (D-CTOB): half their width, half their length, and half the length of the sides along the flow
COVER = (0.12, 0.14, 0.055)
WHITE = (0.85, 0.85, 0.85)
# On the refuelling lid of a C-146A, without that aircraft's military fuel: (text, letters' height, metres from the
# leading edge along the skin, style)
LID_TEXTS = (("PRESSURE FUELING", 0.014, 0.060, "plain"),
             ("MAX FUELING PRESSURE:\nAUTOMATIC MODE 50 PSI / 350 KPA", 0.0062, 0.0855, "plain"),
             ("MANUAL MODE 30 PSI / 200 KPA\nMAX DEFUELING PRESSURE: -10 PSI / -70 KPA", 0.0062, 0.106, "plain"),
             ("FUEL JET A, JET A1\nFURTHER FUELS AND ADDITIVES SEE FCOM", 0.0062, 0.1265, "plain"),
             ("CAUTION\nIF HIGH LEVEL WARNING IS BURNING,\nSTOP PRESSURE REFUELING", 0.0062, 0.157, "boxed"))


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
            rows.add("flush double", across(low, high, spar, upper))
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
    for place in (*COVERS, details.CAP):
        rows.add("seam", cover_path(*place), 0.05)
        rows.add("flush", cover_path(*place, 0.84), 0.05)


def cover_path(x, back, share=1.0):
    """Round a six-sided cover, its points to the front and the rear."""
    wide, long, side = (size * share for size in COVER)
    return [on(x + out, back + along, True) for out, along in
            ((0, -long), (wide, -side), (wide, side), (0, long), (-wide, side), (-wide, -side), (0, -long))]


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
        rows.label("FUEL", 0.022, details.CAP[0], details.CAP[1] + 0.19, True)
        if side > 0:
            refuel(rows)
        rows.join("WING_ROWS_FIXED_" + letter)
        moving(into, side, letter)


def refuel(rows):
    """The closed lid over the pressure refuelling coupling and its panel, with its lettering."""
    (left, right), (front, rear) = details.LID
    step = 0.012                                       # its outer rear corner is stepped, its front corners are cut
    outline = ((left + 0.1, rear), (left, rear), (left, front + step), (left + step, front), (right - step, front),
               (right, front + step), (right, rear - 0.055), (right - step, rear - 0.055), (right - step, rear),
               (left + 0.1, rear))
    rows.add("seam", [on_nose(x, down) for x, down in outline], 0.04)
    middle = (left + right) / 2
    up = (shape.SWEEP, 1, 0)                           # the lines run along the leading edge
    for number, (text, height, down, style) in enumerate(LID_TEXTS):
        share = details.round_nose(middle, False, [down])[0]
        decals.label("WING_LABEL_LID_%d_R" % number, text, height, shape.surface(middle, share, False),
                     shape.facing(middle, share, False), up, rows.tree, rows.into, colour=WHITE, style=style)


def on_nose(x, down):
    """A point of the lower skin so many metres from the leading edge along the skin."""
    return shape.surface(x, details.round_nose(x, False, [down])[0], False)
