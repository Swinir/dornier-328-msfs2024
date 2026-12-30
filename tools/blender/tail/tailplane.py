"""The fixed tailplane on top of the fin, with its boots, and the slots at its tips for the elevators' horns."""
import math

from blender.tail import hinged, shape
from blender.tail.shape import between
from blender.tail.shell import Shell, stab_paint, stab_place

HINGE = hinged.Hinge(shape.stab_half, shape.STAB_GAP)
ROOT = 0.02                  # inside the fin
SLOT = 20.08                 # rear edge of the fixed tip ahead of the horn: drawing, photos 084, 090, 103
HORN = 3.145                 # where the horn begins, drawing
# Width of the black boot behind the leading edge, above and below: photos 005, 009, 010, 013, 101; it ends in a point.
BOOT_ABOVE = shape.smooth(((0.0, 0.15), (2.8, 0.125), (3.08, 0.105), (3.21, 0.08), (3.287, 0.05), (3.335, 0.012)))
BOOT_BELOW = shape.smooth(((0.0, 0.21), (2.8, 0.175), (3.08, 0.145), (3.21, 0.105), (3.287, 0.06), (3.335, 0.012)))
BOOT_END = 3.335
# The brackets of the elevator's hinges: distance from the middle of both edges, and reach behind the hinge. The first
# is the big one beside the fin. Photos 084, 090, 103.
BRACKETS = ((0.145, 0.245, 0.09), (0.90, 0.965, 0.055), (2.60, 2.665, 0.045))
STATIONS = (ROOT, 0.06, 0.10, 0.145, 0.19, 0.245, 0.33, 0.48, 0.68, 0.90, 0.965, 1.315, 1.38, 1.445, 1.7, 2.15, 2.60,
            2.665, 2.85, 3.0, 3.08, HORN)
# The hole for the logo light in the lower skin: its middle (behind the nose, distance from the middle) and radius, from
# photos 084, 093 and 103 (19.84 to 19.94 and 1.37 to 1.40 m; about 0.10 m across). It takes the columns below.
LAMP, LAMP_SIZE = (19.905, 1.38), 0.050
LAMP_COLUMNS = (13, 16)
TIP = (3.18, 3.21, 3.24, 3.265, 3.287, 3.305, 3.32, BOOT_END, 3.344, shape.HALF_SPAN)


def row(out, side, rear):
    """Points of one station from the leading edge: 7 faces of boot, 11 to the slot's line, 2 to the gap."""
    lead, wide = shape.stab_lead(out), between(BOOT_ABOVE if side > 0 else BOOT_BELOW, out)
    step = SLOT
    places = [lead + wide * (k / 7) ** 1.8 for k in range(7)]
    places += [lead + wide + (step - lead - wide) * (k / 11) ** 1.1 for k in range(12)]
    if step < rear:
        places += [(step + rear) / 2, rear]
    return [(x, out, side * (shape.stab_half(x, out) if x > lead else 0.0)) for x in places]


def boot_sheet(boot, rows, side):
    """The boot 2 mm proud of the skin, with its rear edge."""
    raised = [[(x - 0.002 * (1 - k / 7), out, up + side * 0.002 * (k > 0)) for k, (x, out, up) in enumerate(one[:8])]
              for one in rows]
    boot.patch(raised, (-0.6, 0.1, side), "DEICE_BOOT", side)
    boot.patch([[sheet[7], one[7]] for sheet, one in zip(raised, rows)], (1, 0, 0), "DEICE_BOOT", side)


def skin_with_hole(shell, rows):
    """The lower skin behind the boot, with a round hole for the logo light."""
    first, middle = STATIONS.index(LAMP[1]) - 1, STATIONS.index(LAMP[1])
    left, right = LAMP_COLUMNS
    down = (0, 0, -1)
    for some in (rows[:first + 1], rows[middle + 1:]):
        shell.patch([one[7:] for one in some], down, side=-1)
    near, centre, far = rows[first:middle + 2]
    for part in (slice(7, left + 1), slice(right, None)):
        shell.patch([one[part] for one in (near, centre, far)], down, side=-1)
    edge = near[left:right + 1] + [centre[right]] + far[left:right + 1][::-1] + [centre[left]]
    circle = []
    for x, out, _ in edge:
        away = math.hypot(x - LAMP[0], out - LAMP[1]) / LAMP_SIZE
        place = LAMP[0] + (x - LAMP[0]) / away, LAMP[1] + (out - LAMP[1]) / away
        circle.append((*place, -shape.stab_half(*place)))
    shell.patch([line + line[:1] for line in (edge, circle)], down, side=-1)


def half(sign, into):
    """One half: 1 is the right one."""
    place, name = stab_place(sign), "R" if sign > 0 else "L"
    shell, boot = (Shell(place, stab_paint(sign), shape.LEVEL) for _ in range(2))
    for side in (1, -1):
        rows = [row(out, side, HINGE.edge(HINGE.at(out))[0]) for out in STATIONS]
        tip = [rows[-1][:19]] + [row(out, side, SLOT) for out in TIP]
        if side > 0:
            shell.patch([one[7:] for one in rows], (0, 0, side), side=side)
        else:
            skin_with_hole(shell, rows)
        shell.patch([one[7:] for one in tip], (-0.1, 0.3, side), side=side)
        ends = TIP.index(BOOT_END) + 1
        shell.patch([one[:8] for one in tip[ends:]], (-0.3, 0.3, side), side=side)
        boot_sheet(boot, rows[:-1] + tip[:ends + 1], side)
    shell.bridge([one[18] for one in rebuilt(tip)], (1, 0, 0), "BLACK")
    shell.bridge(rebuilt([tip[-1]])[0], (0, 1, 0))
    hinged.open_end(shell, HINGE, HINGE.at(HORN), rebuilt([rows[-1]])[0][18:20], (0, 1, 0))
    edges(shell)
    shell.make("TAIL_STABILISER_" + name, into, origin=(0.0, -20.0, shape.LEVEL))
    boot.make("TAIL_STABILISER_BOOT_" + name, into, origin=(0.0, -20.0, shape.LEVEL))


def rebuilt(rows):
    """The same rows on the upper side."""
    return [[(x, out, abs(up)) for x, out, up in one] for one in rows]


def edges(shell):
    """Cove, lips and brackets along the elevator."""
    found, brackets = [], set()
    for out in STATIONS:
        reach = next((far for one, other, far in BRACKETS if one <= out <= other), None)
        found.append((HINGE.at(out), HINGE.at(out, reach) if reach else None))
    for one, _, _ in BRACKETS:
        brackets.add(STATIONS.index(one))
    hinged.fixed_edge(shell, HINGE, found, brackets)
    shell.bridge(HINGE.cove(found[0][0], 1)[1:3], (0, 1, 0), "PAINT_GREY")


def build(into):
    """Makes both halves; the horizontal tail is fixed (data sheet controls.stabiliser)."""
    for sign in (1, -1):
        half(sign, into)
