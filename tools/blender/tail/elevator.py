"""The elevators, left and right on one hinge line, with the horns at the tips and their trim tabs."""
from datasheet import get

from blender import kit
from blender.tail import hinged, moving, shape, tabs
from blender.tail.shell import Shell, stab_paint, stab_place
from blender.tail.tailplane import HINGE, HORN, SLOT

AIR = 0.012              # gap beside brackets, horn and tab
TAB = hinged.Hinge(shape.stab_half, shape.ELEVATOR_TAB_GAP)
TAB_TRAVEL = 15          # degrees, an estimate: no source gives the elevator tab's travel
CUT = 0.005
# Stations: distance from the middle at the hinge, at the notch line, at the tab's line and at the rear edge; how far
# the notch line lies behind the hinge; rows up to the next one. The inner end slants (photos 084, 103); tab 0.19 to
# 1.73 m from the middle (drawing).
KEYS = ((0.262, 0.245, 0.215, 0.205, 0.072, 2), (0.888, 0.888, 0.888, 0.888, 0.072, 1),
        (0.977, 0.977, 0.977, 0.977, 0.072, 2),
        (1.725, 1.725, 1.725, 1.735, 0.062, 2), (2.588, 2.588, 2.588, 2.588, 0.062, 1),
        (2.677, 2.677, 2.677, 2.677, 0.062, 2), (HORN + AIR, HORN + AIR, HORN + AIR, HORN + AIR, 0.05, 6),
        (shape.HALF_SPAN,) * 4 + (0.05, 0))
NOTCHED = (1, 4)
TAB_ROWS = (0, 3)
TIP_ROWS = (0.0, 0.4, 0.8, 0.91, 0.97, 0.99, 1.0)
HORN_FRONT = SLOT + 0.028


def rows():
    """The elevator's rows from the fin to the tip, and the number of each key row."""
    found, numbers = [], []
    for key, after in zip(KEYS, KEYS[1:] + KEYS[-1:]):
        numbers.append(len(found))
        parts = max(1, key[5])
        for k in range(parts):
            share = TIP_ROWS[k] if key is KEYS[-2] else k / parts
            near, notch, tab, rear, deep = (a + (b - a) * share for a, b in zip(key[:5], after[:5]))
            place = TAB.edge(TAB.at(tab))
            found.append((HINGE.at(near), HINGE.at(notch, deep), place, (shape.between(shape.STAB_TRAIL, rear), rear)))
    return found, numbers


def half(sign, into):
    """One elevator: 1 is the right one. A turn round the axis to the right wing moves the rear edge down."""
    name = "R" if sign > 0 else "L"
    place, painted = stab_place(sign), stab_paint(sign)
    shell, (grid, numbers) = Shell(place, painted, shape.LEVEL), rows()
    notches = [i for key in NOTCHED for i in range(numbers[key], numbers[key + 1])]
    beside = range(numbers[TAB_ROWS[0]], numbers[TAB_ROWS[1]])
    moving.Moving(shell, HINGE, grid, notches, beside, numbers[-2], lambda i: (HORN_FRONT, grid[i][0][1]), middle=4,
                  rear=2, black=8).build()
    part = grid[beside[0]:beside[-1] + 2]
    tabs.tab_cove(shell, TAB, [TAB.at(one[2][1]) for one in part])
    (x0, out0), (x1, out1) = HINGE.ends
    made = shell.make("TAIL_ELEVATOR_" + name, into, origin=(0.0, -x0, shape.LEVEL))
    axis = (out1 - out0, -sign * (x1 - x0), 0.0)
    up, down = get("controls.elevator_up"), get("controls.elevator_down")
    kit.moves(made, "ELEVATOR", [(0, {"turn": (axis, -up)}), (50, {"turn": (axis, 0)}), (100, {"turn": (axis, down)})])
    small, spots = Shell(place, painted, shape.LEVEL), []
    for number, one in enumerate(part):
        move = CUT if number == 0 else -CUT if number == len(part) - 1 else 0.0
        rear = one[3][1] + move
        spots.append((TAB.at(one[2][1] + move), (shape.between(shape.STAB_TRAIL, rear), rear)))
    tabs.tab(small, TAB, spots, 2)
    x, out = spots[0][0]
    tab = small.make("TAIL_ELEVATOR_TAB_" + name, into, made, (sign * out, -x, shape.LEVEL))
    (x0, out0), (x1, out1) = TAB.ends
    axis = (out1 - out0, -sign * (x1 - x0), 0.0)
    kit.moves(tab, "ELEVATOR_TRIM", [(0, {"turn": (axis, -TAB_TRAVEL)}), (50, {"turn": (axis, 0)}),
                                     (100, {"turn": (axis, TAB_TRAVEL)})])


def build(into):
    """Makes both elevators and their tabs."""
    for sign in (1, -1):
        half(sign, into)
