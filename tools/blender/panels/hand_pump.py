"""The hand pump at the pedestal's rear end: its pale cover with the step warnings, and under it the pump, its lever and
the selector (AOM volume 2, PDF pages 95, 415 and 416).

The manual says how they work: the cover opens, the lever comes up from its place on the left and goes from side to
side, a stop on top of it turns, and the selector's handle is pulled up to fill the parking brake's accumulator. No
source shows the open cover, so that it opens forwards, and all shapes and sizes under it, are estimates.
data/model-behaviours.json has the clicks: an open cover does not close over a lever or a selector that is up.
"""
from blender import kit
from blender.panels import fasteners, paints
from blender.panels.board import Board, make
from blender.panels.places import AFT, COVER_REAR
from blender.panels.solids import bar, block, lathe, level, loft, rect, ring, total, tube

LONG, WIDE = AFT.origin.y - COVER_REAR, 0.2930              # it lies between the folded edges of the sides
TOP = 0.0080                                                # the cover's upper face over the panels
DEEP = -0.075                                               # the floor of the well
PIVOT = (0.004, -0.092, -0.052)                             # of the lever, on AFT
STOWED, SWING = 84, 24                                      # degrees to the left when stowed, and to each side


def build(into):
    """All of it."""
    well(into)
    cover(into)
    lever(into)
    selector(into)


def cover(into):
    """The lid, hinged at its front edge."""
    middle = -LONG / 2 + 0.0010                             # of the lid, from its hinge
    lid = loft([[(x, y + middle, z - TOP) for x, y in rect(WIDE - 2 * cut, LONG - 2 * cut, 0.0070 - cut, 6)]
                for z, cut in ((-0.0060, 0.0), (0.0040, 0.0), (0.0056, 0.0003), (0.0069, 0.0011), (0.0077, 0.0024),
                               (TOP, 0.0040))], paints.SIDES, floor=True)
    hinge = AFT.moved(0, -0.0020, TOP)
    made = make("PANELS_PUMP_COVER", lid, into, matrix=hinge.matrix())
    kit.moves(made, "HANDPUMP_COVER", [[0, {}], [100, {"turn": ((1, 0, 0), -100)}]])
    marks = Board("PANELS_PUMP_COVER_MARKS", hinge.moved(0, middle + 0.010, 0.0), into)
    for way in (-1, 1):
        stripes(marks, way * 0.112, 0.0, 0.064, 0.0165)
        marks.text("NO STEP", way * 0.112, 0.0, 0.0075, 0.0004, made, style="plain", colour=(0.45, 0.06, 0.04))
    plate = rect(0.104, 0.0260, 0.0125, 4)
    marks.fix(loft([level(plate, 0.0), level(plate, 0.0006)], paints.BLUE))
    marks.fix(ring(rect(0.100, 0.0220, 0.0105, 4), rect(0.0988, 0.0208, 0.0099, 4), 0.0006, 0.0008, paints.WHITE))
    marks.text("UNLOCK COVER\nFOR HAND PUMP ACCESS", 0, 0, 0.0048, 0.0006, made, style="plain")
    make(marks.name, marks.still.moved(0, middle + 0.010, 0.0), into, made)


def stripes(board, u, v, wide, high):
    """A border of slanting orange dashes on white."""
    board.fix(block(wide, high, 0.0, 0.0003, paints.WHITE), u, v)
    for way in (-1, 1):
        for i in range(12):
            x, y = u - wide / 2 + wide * (i + 0.5) / 12, v + way * (high / 2 - 0.0011)
            dash(board, x, y, 0.0010, 0.0009)
        for i in range(3):
            dash(board, u + way * (wide / 2 - 0.0011), v - 0.0042 + 0.0042 * i, 0.0009, 0.0010)


def dash(board, x, y, wide, high):
    """One of them."""
    board.fix(bar((x - wide, y - high, 0), (x + wide, y + high, 0), 0.0014, 0.0003, paints.ORANGE, 0.0002))


def well(into):
    """What is under the cover and never moves: the box, the pump with its pipes, the lever's guide and the words."""
    long = LONG - 0.0085                                    # its rear wall stands before the pedestal's rear end
    middle = -long / 2 - 0.0025
    board = Board("PANELS_PUMP_WELL", AFT, into)
    outer, inside = rect(WIDE - 0.002, long), rect(WIDE - 0.008, long - 0.006)
    # its walls are seen from within alone
    board.fix(ring(outer, inside, DEEP, -0.0070, paints.DARK), 0, middle)
    board.fix(block(WIDE - 0.008, long - 0.006, DEEP - 0.001, DEEP, paints.DARK), 0, middle)
    x, y, z = PIVOT
    board.fix(block(0.064, 0.044, DEEP, z - 0.004, paints.METAL, 0.0020, 0.0040), x, y)
    for way in (-1, 1):                                     # the fork that holds the lever, along the aircraft
        board.fix(block(0.022, 0.0050, z - 0.004, z + 0.012, paints.METAL, 0.0010, 0.0020), x, y + way * 0.0140)
    board.fix(lathe([(0.0150, 0.0), (0.0150, 0.0860), (0.0130, 0.0880)], paints.GREY, 20, floor=True).turned("Y", 90),
              x + 0.0320, y, z - 0.0060)                   # the cylinder
    for off, bend in ((0.016, 0.030), (-0.016, 0.046)):     # its two pipes
        board.fix(tube([(x - 0.020, y + off, DEEP + 0.010), (x - 0.050 - bend, y + off, DEEP + 0.010),
                        (x - 0.062 - bend, y + off + 0.008, DEEP + 0.010), (x - 0.062 - bend, 0.0, DEEP + 0.010)],
                       0.0030, paints.METAL, 8))
    for u, v in ((-0.139, -0.012), (0.139, -0.012), (-0.139, -0.116), (0.139, -0.116)):
        board.fix(fasteners.screw(0.0030), u, v, DEEP, small=True)
    plate = (0.105, -0.034)                                 # the selector's, a step under the cover
    board.fix(block(0.066, 0.044, DEEP, -0.030, paints.DARK, 0.0010, 0.0030), *plate)
    board.fix(ring(rect(0.062, 0.040, 0.0030), rect(0.0608, 0.0388, 0.0026), -0.0300, -0.0298, paints.WHITE), *plate)
    board.fix(lathe([(0.0090, -0.0300), (0.0090, -0.0280), (0.0075, -0.0270)], paints.METAL, 18), plate[0] - 0.018,
              plate[1])
    board.text("PULL:\nPARK BRAKE\nACCU CHARGE", plate[0] + 0.010, plate[1] + 0.0075, 0.0026, -0.0298)
    board.text("PUSH:\nLDG GEAR", plate[0] + 0.010, plate[1] - 0.0100, 0.0026, -0.0298)
    board.finish()


def lever(into):
    """The pump's lever with the stop that keeps the hand from slipping."""
    rod = tube([(0, 0, -0.004), (0, 0, 0.030), (0, 0, 0.092)], [0.0070, 0.0065, 0.0060], paints.METAL, 14)
    grip = lathe([(0.0075, 0.050), (0.0105, 0.053), (0.0110, 0.090), (0.0105, 0.112), (0.0085, 0.116)], paints.KNOB,
                 20, floor=True)
    stop = block(0.0080, 0.0360, 0.1160, 0.1220, paints.RED, 0.0010, 0.0030, floor=True)
    hub = lathe([(0.0095, -0.0110), (0.0095, 0.0110)], paints.METAL, 18, floor=True).turned("X", 90)
    stowed = total([rod, grip, stop, hub]).turned("Y", -STOWED)
    made = make("PANELS_PUMP_LEVER", stowed, into, matrix=AFT.matrix(*PIVOT))
    turn = [[at, {"turn": ((0, 1, 0), STOWED + degrees)}] for at, degrees in ((0, -STOWED), (50, -SWING), (100, SWING))]
    kit.moves(made, "HANDPUMP_LEVER", turn)


def selector(into):
    """The handle of the selector valve: down for the landing gear, up for the parking brake's accumulator."""
    handle = lathe([(0.0035, -0.0200), (0.0035, 0.0040), (0.0100, 0.0060), (0.0110, 0.0100), (0.0100, 0.0140),
                    (0.0060, 0.0155)], [paints.METAL] + [paints.RED] * 5, 20)
    made = make("PANELS_PUMP_SELECTOR", handle, into, matrix=AFT.matrix(0.087, -0.034, -0.0290))
    kit.moves(made, "HANDPUMP_SELECTOR", [[0, {}], [100, {"slide": (0, 0, 0.0170)}]])
