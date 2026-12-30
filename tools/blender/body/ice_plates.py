"""The plates beside the propellers that take the ice thrown off the blades (photos 005, 010, 015, 090): a second skin
on the cabin's side from the wing fairing's edge down below the lap joint, round the second window."""
from blender.body import grid, openings, sheets, surface

FRONT, REAR, LOW = 5.270, 6.360, -0.990  # 005, 010 and 015 agree within 20 mm
THICK = 0.002  # estimate


def outline(side, inside=0.0):
    """The plate's outline on the flat net, or a line `inside` metres within it."""
    front, rear = (openings.fairing_edge(back, -0.015 - inside) for back in (FRONT, REAR))
    middle = (FRONT + REAR) / 2
    low = abs(surface.at_height(middle, LOW, side)[1]) - inside / grid.ROUND_METRES
    corners = [(FRONT + inside, front), (REAR - inside, rear), (REAR - inside, low), (FRONT + inside, low)]
    return [(back, side * around % 2.0) for back, around in openings.fine(corners, 0.10)]


def build(into):
    for side, letter, window in ((-1, "L", openings.WINDOWS_LEFT[1]), (1, "R", openings.WINDOWS_RIGHT[1])):
        hole = grid.flat(openings.window(window, side, grow=0.010))
        sheets.raised("BODY_ICE_PLATE_" + letter, outline(side), THICK, "PAINT_BODY", into, holes=(hole,))
