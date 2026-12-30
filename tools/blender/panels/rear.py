"""The circuit breaker panel on the avionics rack behind the first officer's seat: eight rows of eight, S to Z.

Layout, names and amperes are those of the drawing in the turboprop's operating manual, AOM volume 2, PDF page 236; the
sizes follow it as in breakers.py. AOM volume 1, PDF page 53, shows where it hangs. Nothing lights it.
"""
from blender.panels import breaker_names, fasteners, paints
from blender.panels.board import Board
from blender.panels.breakers import PITCH, breaker, foot, groups
from blender.panels.places import REAR, REAR_SIZE, REAR_THICK
from blender.panels.solids import block

ROWS, COUNT = "STUVWXYZ", 8
FIRST = -PITCH * (COUNT - 1) / 2
TOP, DOWN = 0.131, 0.0323                 # the height of the first row's breakers, and from one row to the next
NAMES, HEAD = 0.0162, 0.0285              # over the breakers: their names, and the line that names both voltages
LETTER, HEADING, SIDE, HALF = 0.0862, 0.0965, 0.0815, 0.0062
VOLTS = (("26V", 1, 4), ("115V", 5, 8))   # of the inverters


def build(into):
    """The whole panel."""
    wide, high = REAR_SIZE
    board = Board("PANELS_REAR", REAR, into)
    board.fix(block(wide, high, -REAR_THICK, 0.0, paints.BLUE, 0.0012, 0.0060))
    for u in (0.012 - wide / 2, wide / 2 - 0.012):
        for v in (0.010 - high / 2, high / 2 - 0.010):
            board.fix(fasteners.dzus(300 * v), u, v, small=True)
    groups(board, FIRST, TOP + HEAD, VOLTS, tall=0.0024)
    for i, row in enumerate(ROWS):
        at = TOP - DOWN * i
        for j, place in enumerate(breaker_names.places(row)):
            u, spot = FIRST + PITCH * j, "%s%d" % (row, j + 1)
            breaker(board, "BREAKER_REAR_" + spot, u, at, place, spot, plain=True)
            if place[0]:
                board.text(place[0], u, at + NAMES, 0.0021, style="plain")
        for side, heading in zip((-1, 1), breaker_names.HEADINGS[row]):
            board.text(row, side * LETTER, at + NAMES, 0.0032, style="plain")
            board.text(heading, side * HEADING, at + NAMES, 0.0020, style="plain")
        for u in (-SIDE, 0.0, SIDE) if row in "ST" else (-SIDE, SIDE):
            board.line([(u, at + NAMES - HALF), (u, at + NAMES + HALF)], 0.0005)
    last = TOP - DOWN * (len(ROWS) - 1)
    foot(board, FIRST, COUNT, last - 0.0130, last - 0.0185, (("BUS 2", 1, COUNT),))
    board.finish()
