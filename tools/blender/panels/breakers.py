"""Circuit breaker panels: five rows of 28 places over the pilots' heads behind the overhead, and six rows of nine on
each side wall behind the side consoles.

Layout, names and amperes are those of the turboprop's operating manual, AOM volume 2, PDF pages 231 to 235; the sizes
follow its drawings, measured with the breakers' usual distance of 20.5 mm (an estimate).
"""
from blender import kit
from blender.panels import breaker_names, fasteners, paints
from blender.panels.board import Board, write_down
from blender.panels.places import (BREAKERS, BREAKERS_LENGTH, OVERHEAD_HALF, SIDE_LEFT, SIDE_RIGHT, SIDE_SIZE, Frame)
from blender.panels.solids import Solid, block, loft, level, rect

PITCH, FIRST = 0.0205, -0.277
ROWS = (("E", 0.018), ("D", 0.056), ("C", 0.094), ("B", 0.132), ("A", 0.170))      # from the front to the rear
RAISED = 0.0020
PULL = 0.0060
BUSES = (("BUS 1", 1, 8), ("ESSENTIAL BUS", 9, 26), ("BUS 2", 27, 28))
# A side panel: its size, the height of a step and of the part that holds the breakers, and how far a step stands out.
WALL_WIDE, WALL_HIGH, STEP, FACE, OUT = 0.212, 0.367, 0.054, 0.028, 0.0125
WALL_FIRST = -0.076
WALLS = {"L": ("FGHIKL", "NON-ESSENTIAL BUS 1", SIDE_LEFT), "R": ("MNOPQR", "NON-ESSENTIAL BUS 2", SIDE_RIGHT)}


def breaker(board, name, u, v, place, spot, plain=False):
    """What stands at one place: a breaker with its own clip (0 is in, 100 is popped out), or a blank plug. `plain`
    breakers have about half the detail."""
    words, amperes, collar = place
    if not amperes:
        board.fix(fasteners.breaker_blank(), u, v)
        return
    base = fasteners.breaker_base(plain)
    board.fix(base + fasteners.breaker_collar() if collar else base, u, v)
    made = board.thing("PANELS_" + name, fasteners.breaker_button(6 if plain else 10), u, v)
    made["detail"] = 1
    board.text(amperes, u, v, 0.0026, 0.0110, made, "PANELS_LEGEND_" + name, "plain")
    kit.moves(made, "CTL_" + name, [[0, {}], [100, {"slide": (0, 0, PULL)}]])
    sure = spot not in breaker_names.UNSURE
    write_down("CTL_" + name, made, "button", "%s %s" % (spot, words.replace("\n", " ")), {"IN": 0, "OUT": 100}, sure,
               collar=collar, amperes=float(amperes.replace("\u00bd", ".5")),
               note="AOM 2, PDF pages 231-235" + ("" if sure else "; the name was read at the scan's limit"))


def ceiling(into):
    """The breaker panel behind the overhead switches."""
    board = Board("PANELS_BREAKERS", BREAKERS.moved(0, 0, RAISED), into)
    wide = 2 * OVERHEAD_HALF
    board.fix(block(wide, BREAKERS_LENGTH, -RAISED, 0.0, paints.BLUE, 0.0010), 0, BREAKERS_LENGTH / 2)
    for i, (row, v) in enumerate(ROWS):
        strip = v + 0.0190
        board.fix(block(wide - 0.010, 0.0130, 0.0, 0.0004, paints.DARK), 0, strip)
        for j, place in enumerate(breaker_names.places(row)):
            u = FIRST + PITCH * j
            breaker(board, "BREAKER_%s%02d" % (row, j + 1), u, v, place, "%s%d" % (row, j + 1))
            if place[0]:
                board.text(place[0], u, strip, 0.0020, 0.0004, style="plain")
        for way, words in zip((-1, 1), breaker_names.HEADINGS[row]):
            board.text(words, way * 0.3100, strip, 0.0021, 0.0004, style="plain")
            board.text(row, way * 0.2935, strip, 0.0034, 0.0004, style="plain")
            board.fix(fasteners.dzus(30 * i), way * 0.318, v, small=True)
        for _, first, _ in BUSES:
            u = FIRST + PITCH * (first - 1.5)
            board.fix(block(0.0005, 0.0110, 0.0004, 0.0006, paints.WHITE), u, strip)
    for j in range(5):                                       # the hatching of the four on emergency power
        for shift in (-0.0010, 0.0010):
            board.fix(block(0.0005, 0.0120, 0.0004, 0.0006, paints.WHITE), FIRST + PITCH * (j - 0.5) + shift,
                      ROWS[-1][1] + 0.0190, spin=-25)
    foot(board, FIRST, 28, 0.0068, 0.0026, BUSES)
    board.finish()
    housing(BREAKERS, wide, BREAKERS_LENGTH, 0.050, "PANELS_BREAKERS_BOX", into)


def foot(board, start, count, numbers, line, buses):
    """The column numbers and the lines that name the buses."""
    for j in range(count):
        board.text(str(j + 1), start + PITCH * j, numbers, 0.0020, style="plain")
    for words, first, last in buses:
        left, right = start + PITCH * (first - 1.35), start + PITCH * (last - 0.65)
        middle, half = (left + right) / 2, 0.0006 * len(words) + 0.0012
        board.line([(left, line), (middle - half, line)], 0.0004)
        board.line([(middle + half, line), (right, line)], 0.0004)
        board.text(words, middle, line, 0.0017, style="plain")


def housing(frame, wide, high, deep, name, into):
    """The sides of the box behind a flat panel whose lower edge is the frame's origin."""
    outline = [(x, y + high / 2) for x, y in rect(wide, high)]
    board = Board(name, frame, into)
    board.still = loft([level(outline, -deep), level(outline, 0.0)], paints.BLUE, cap=False)
    board.finish()


def steps(count):
    """The sawtooth of a side panel: breakers on faces that look down a little, names on faces that look up."""
    top, half, solid = WALL_HIGH / 2, WALL_WIDE / 2, Solid()
    start = count * STEP / 2
    line = [(top, 0.0), (top, OUT)]
    for i in range(count):
        line += [(start - STEP * i, OUT), (start - STEP * i - FACE, 0.0)]
    line += [(start - STEP * count, OUT), (-top, OUT), (-top, 0.0)]
    for side in (-half, half):
        solid.points += [(side, v, w) for v, w in line]
    size = len(line)
    for i in range(size - 1):
        solid.faces.append((i + 1, i + 1 + size, i + size, i))
        solid.paints.append(paints.BLUE)
    for i in range(count):                                   # the ends of the steps, tooth by tooth
        for ridge in (2 + 2 * i, 4 + 2 * i):
            low = 3 + 2 * i
            solid.paints += [paints.BLUE] * 2
            foot_at = len(solid.points)
            solid.points += [(-half, line[ridge][0], 0.0), (half, line[ridge][0], 0.0)]
            left, right = (ridge, foot_at, low), (ridge + size, low + size, foot_at + 1)
            solid.faces += [left, right] if ridge < low else [left[::-1], right[::-1]]
    for ridge, end in ((2, 1), (2 + 2 * count, 3 + 2 * count)):
        foot_at = len(solid.points)
        solid.points += [(-half, line[ridge][0], 0.0), (half, line[ridge][0], 0.0)]
        edge = 0 if end == 1 else size - 1
        left, right = (end, edge, foot_at, ridge), (end + size, ridge + size, foot_at + 1, edge + size)
        solid.faces += [left, right] if end == 1 else [left[::-1], right[::-1]]
        solid.paints += [paints.BLUE] * 2
    return solid


def leaning(frame, v, w, over, run):
    """A frame at a height on a side panel, whose top leans out (`over` > 0) or back by over / run."""
    up = frame.up * run + frame.out * over
    return Frame(frame.at(0, v, w), frame.across, up)


def wall(side, into):
    """The panel beside a pilot's seat, on the plate that fills the opening in the side wall."""
    letters, bus, frame = WALLS[side]
    wide, high = SIDE_SIZE
    board = Board("PANELS_BREAKERS_WALL_" + side, frame.moved(0, 0, RAISED), into)
    board.fix(block(wide, high, -RAISED, 0.0, paints.SIDES, 0.0010, 0.0060))
    board.fix(steps(len(letters)))
    for u in (-0.065, 0.065):
        for v in (-0.175, 0.175):
            board.fix(fasteners.dzus(300 * v), u, v, OUT, small=True)
    board.finish()
    for i, row in enumerate(letters):
        ridge = len(letters) * STEP / 2 - STEP * i
        holds = Board("PANELS_BREAKERS_%s" % row, leaning(board.frame, ridge - FACE, 0.0, OUT, FACE), into)
        for j, place in enumerate(breaker_names.places(row)):
            breaker(holds, "BREAKER_WALL_%s_%s%d" % (side, row, j + 1), WALL_FIRST + PITCH * j, 0.0110, place,
                    "%s%d" % (row, j + 1), plain=True)
        holds.finish()
        names = Board("PANELS_BREAKERS_NAMES_%s" % row, leaning(board.frame, ridge - FACE, 0.0, -OUT, STEP - FACE),
                      into)
        names.fix(block(WALL_WIDE - 0.004, 0.0215, 0.0, 0.0003, paints.DARK), 0, -0.0150)
        front = Board("PANELS_BREAKERS_WORDS_%s" % row, names.frame.moved(0, 0, 0.0003), into)
        last = row == letters[-1]
        middle = -0.0095 if last else -0.0145
        for j, place in enumerate(breaker_names.places(row)):
            if place[0]:
                front.text(place[0], WALL_FIRST + PITCH * j, middle, 0.0021, style="plain")
        if breaker_names.HEADINGS[row][0]:
            front.text(breaker_names.HEADINGS[row][0], -0.0970, middle, 0.0018, style="plain")
        front.text(row, -0.0885, middle, 0.0032, style="plain")
        if last:
            foot(front, WALL_FIRST, 9, -0.0168, -0.0216, ((bus, 1, 9),))
        names.finish()
        front.finish()
    housing(frame.moved(0, -high / 2), wide, high, 0.010, "PANELS_BREAKERS_WALL_BOX_" + side, into)


def build(into):
    """The breakers of the ceiling and of both side walls."""
    ceiling(into)
    for side in WALLS:
        wall(side, into)
