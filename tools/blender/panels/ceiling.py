"""The circuit breaker panel over the pilots' heads: five steps behind the overhead switches.

The shape comes from photos of three turboprops: each step has a dark, shiny plate with the lit names, which looks
forward, then a blue face with the breakers and a bent lip whose edge is worn to the metal. Names, amperes and collars
are those of the operating manual, AOM volume 2, PDF pages 231 and 232.
"""
from blender.panels import breaker_names, fasteners, paints
from blender.panels.board import Board
from blender.panels.breakers import PITCH, breaker, foot, housing
from blender.panels.places import BREAKERS, BREAKERS_LENGTH, OVERHEAD_HALF
from blender.panels.solids import block, extruded, flat, rect

FIRST = -0.277
ROWS = (("E", 0.0255), ("D", 0.0635), ("C", 0.1015), ("B", 0.1395), ("A", 0.1775))  # from the front to the rear
BUSES = (("BUS 1", 1, 8), ("ESSENTIAL BUS", 9, 26), ("BUS 2", 27, 28))
RAISED = 0.0020
HALF = 0.3125                       # of the steps; beside them run two flat rails
LIP, LOW = 0.0065, 0.0012           # how high a step's lip and its lowest corner stand over the panel
# From a row's middle, in metres: the lip in front, where its bend starts, the rear end of the face, the next lip.
FRONT, BEND, REAR, NEXT = -0.0135, -0.0072, 0.0130, 0.0245


def profile():
    """The steps seen from the side, from the front to the rear: points (v, height) and the paint of each piece."""
    line, colours = [(0.0, LOW)], []
    for _, v in ROWS:
        line += [(v + FRONT - 0.0004, LIP), (v + FRONT + 0.0004, LIP), (v + BEND, LOW), (v + REAR, LOW)]
        colours += [paints.KNOB, paints.METAL, paints.BLUE, paints.BLUE]
    rear = ROWS[-1][1] + NEXT
    line += [(rear, LIP), (rear + 0.0008, LIP), (BREAKERS_LENGTH, LIP - 0.0010)]
    return line, colours + [paints.KNOB, paints.METAL, paints.BLUE]


def name_plate(frame, lip):
    """The frame of a plate with names: its origin lies in the middle of the plate that ends at a lip."""
    run = NEXT - REAR
    middle = frame.at(0, lip - run / 2, (LIP + LOW) / 2)
    return type(frame)(middle, frame.across, frame.up * run + frame.out * (LIP - LOW))


def gloss(plate):
    """The clear front of a plate with names: it mirrors the windows, as the lettering under it does not."""
    plate.fix(flat(rect(2 * HALF, 0.0118), 0.0006, paints.SHINE))


def build(into):
    """The steps with their breakers, names and rails, and the box behind them."""
    frame = BREAKERS.moved(0, 0, RAISED)
    board = Board("PANELS_BREAKERS", frame, into)
    board.fix(extruded(*profile(), HALF))
    rail = OVERHEAD_HALF - HALF
    for way in (-1, 1):
        board.fix(block(rail, BREAKERS_LENGTH, -RAISED, LIP, paints.BLUE, 0.0010), way * (HALF + rail / 2),
                  BREAKERS_LENGTH / 2)
    for i, (row, v) in enumerate(ROWS):
        faces = Board("PANELS_BREAKERS_" + row, frame.moved(0, 0, LOW), into)
        for j, place in enumerate(breaker_names.places(row)):
            breaker(faces, "BREAKER_%s%02d" % (row, j + 1), FIRST + PITCH * j, v, place, "%s%d" % (row, j + 1))
        faces.finish()
        names(row, name_plate(frame, v + NEXT), into)
        for way in (-1, 1):
            board.fix(fasteners.dzus(30 * i), way * (HALF + rail / 2), v, LIP, small=True)
    numbers = Board("PANELS_BREAKERS_FOOT", name_plate(frame, ROWS[0][1] + FRONT), into)
    foot(numbers, FIRST, 28, 0.0012, -0.0030, BUSES, "lit")
    gloss(numbers)
    numbers.finish()
    board.finish()
    housing(BREAKERS, 2 * OVERHEAD_HALF, BREAKERS_LENGTH, 0.050, "PANELS_BREAKERS_BOX", into)


def names(row, frame, into):
    """The lit names of one row, its letter and headings at both ends, and the lines between the buses."""
    plate = Board("PANELS_BREAKERS_NAMES_" + row, frame, into)
    for j, place in enumerate(breaker_names.places(row)):
        if place[0]:
            plate.text(place[0], FIRST + PITCH * j, 0, 0.0020)
    for way, words in zip((-1, 1), breaker_names.HEADINGS[row]):
        plate.text(words, way * 0.3058, 0, 0.0018)
        plate.text(row, way * 0.2952, 0, 0.0032)
    for _, first, _ in BUSES:
        plate.fix(block(0.0005, 0.0095, 0.0, 0.0002, paints.WHITE), FIRST + PITCH * (first - 1.5), 0)
    if row == "A":                                           # the hatching of the four on emergency power
        for j in range(5):
            for shift in (-0.0010, 0.0010):
                plate.fix(block(0.0005, 0.0100, 0.0, 0.0002, paints.WHITE), FIRST + PITCH * (j - 0.5) + shift, 0,
                          spin=-25)
    gloss(plate)
    plate.finish()
