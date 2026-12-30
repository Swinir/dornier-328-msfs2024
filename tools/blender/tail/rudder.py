"""The rudder with its horn above the tailplane, and its two tabs one above the other."""
from datasheet import get

from blender import kit
from blender.tail import hinged, moving, shape, tabs
from blender.tail.fin import RUDDER
from blender.tail.shell import Shell, fin_place, fin_paint

HINGE = hinged.Hinge(shape.fin_half, shape.RUDDER_GAP)
HINGE.half = shape.rudder_half
TAB = hinged.Hinge(shape.rudder_half, shape.TAB_GAP)
HORN_AIR = 0.05          # width of the black gap ahead of the horn: photos 005, 013, 103
# Rows from the bottom: heights at the gap to the fin, at the notch line, at the tabs' line and at the rear edge, how
# far the notch line lies behind the hinge, and the number of rows up to the next one. Notches: photos 005, 013, 019,
# 103; tab ends: photos 005, 008, 013, 015.
KEYS = ((0.722, 0.672, 0.628, 0.600, 0.09, 2), (0.945, 0.813, 0.790, 0.765, 0.205, 1),
        (1.017, 0.885, 0.860, 0.830, 0.205, 1), (1.155, 1.168, 1.10, 1.06, 0.088, 2),
        (1.470, 1.408, 1.36, 1.32, 0.088, 4), (2.43, 2.40, 2.335, 2.262, 0.088, 2),
        (2.812, 2.820, 2.74, 2.68, 0.088, 1), (2.962, 2.880, 2.87, 2.82, 0.088, 4),
        (3.76, 3.72, 3.605, 3.535, 0.088, 1), (3.972, 3.980, 3.90, 3.85, 0.088, 1),
        (4.102, 4.035, 4.04, 4.03, 0.088, 2), (4.568, 4.568, 4.568, 4.568, 0.088, 5),
        (4.858, 4.860, 4.867, 4.870, 0.088, 0))
NOTCHED = (1, 3, 6, 9)   # key rows below a notch
LOWER, UPPER = (0, 5), (5, 8)  # key rows at the ends of the tabs
TOP_ROWS = (0.0, 0.35, 0.65, 0.86, 0.95, 1.0)
CUT = 0.006              # gap beside a tab
TAB_TRAVEL = 21          # degrees, findings.md: tab stops of the 328-300's rudder; the data sheet gives none


def rows():
    """The rudder's rows and the number of each key row."""
    found, numbers = [], []
    for key, after in zip(KEYS, KEYS[1:] + KEYS[-1:]):
        numbers.append(len(found))
        parts = max(1, key[5])
        for k in range(parts):
            share = TOP_ROWS[k] if key is KEYS[-2] else k / parts
            gap, notch, tab, rear, deep = (a + (b - a) * share for a, b in zip(key[:5], after[:5]))
            level = gap >= KEYS[-2][0]
            spot = HINGE.at(gap) if level else RUDDER.from_edge(gap)
            found.append((spot, HINGE.at(notch, deep), TAB.edge(TAB.from_edge(tab)), shape.on_line(shape.TRAIL, rear)))
    return found, numbers


def horn_front(row):
    height = row[0][1]
    return shape.on_line(shape.HORN_GAP, height)[0] + HORN_AIR, height


def turned(line, degrees):
    """The upward axis of a hinge in the aircraft's axes, with a turn round it: positive moves the rear edge right."""
    (x0, z0), (x1, z1) = line.ends
    return (0.0, x0 - x1, z1 - z0), degrees


def make_tab(name, part, into, parent, clip):
    """One tab between two rows of the rudder, on the hinge line they share."""
    shell, spots = Shell(fin_place, fin_paint), []
    for number, row in enumerate(part):
        move = CUT if number == 0 else -CUT if number == len(part) - 1 else 0.0
        height, rear = row[2][1] + move, row[3][1] + move
        spots.append((TAB.from_edge(height), shape.on_line(shape.TRAIL, rear)))
    tabs.tab(shell, TAB, spots)
    x, z = spots[0][0]
    made = shell.make(name, into, parent, (0.0, -x, z))
    kit.moves(made, clip, [(0, {"turn": turned(TAB, -TAB_TRAVEL)}), (50, {"turn": turned(TAB, 0)}),
                           (100, {"turn": turned(TAB, TAB_TRAVEL)})])
    return made


def build(into):
    """Makes TAIL_RUDDER, TAIL_RUDDER_TAB_UPPER and TAIL_RUDDER_TAB_LOWER."""
    shell = Shell(fin_place, fin_paint)
    grid, numbers = rows()
    notches = [i for key in NOTCHED for i in range(numbers[key], numbers[key + 1])]
    beside = range(numbers[LOWER[0]], numbers[UPPER[1]])
    moving.Moving(shell, HINGE, grid, notches, beside, numbers[-2], lambda i: horn_front(grid[i])).build()
    lower, upper = (grid[numbers[a]:numbers[b] + 1] for a, b in (LOWER, UPPER))
    tabs.tab_cove(shell, TAB, [TAB.from_edge(row[2][1]) for row in lower + upper[1:]])
    x, z = HINGE.ends[0]
    made = shell.make("TAIL_RUDDER", into, None, (0.0, -x, z))
    left, right = get("controls.rudder_left"), get("controls.rudder_right")
    kit.moves(made, "RUDDER", [(0, {"turn": turned(HINGE, -left)}), (50, {"turn": turned(HINGE, 0)}),
                               (100, {"turn": turned(HINGE, right)})])
    make_tab("TAIL_RUDDER_TAB_UPPER", upper, into, made, "RUDDER_TRIM")
    make_tab("TAIL_RUDDER_TAB_LOWER", lower, into, made, "RUDDER_SPRING_TAB")
    return made
