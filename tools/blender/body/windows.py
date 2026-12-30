"""The cabin windows: a painted step, a dark seal, the glass set in behind it, and the light trim inside.

Glass 244 x 397 mm (Fairchild Dornier 1999); in photos 005, 010 and 015 it lies about 10 mm behind the skin with a dark
line round it. The trim behind it is an estimate."""
from blender.body import grid, openings, sheets

DEPTH = 0.055  # from the skin to the cabin's lining, estimate
OUTER = [(0.0, 0.0, 0), (0.0025, 0.0025, 70), (0.003, 0.012, 90)]
SEAL = [(0.003, 0.012, 0), (0.010, 0.012, 0), (0.010, 0.016, 90)]
TRIM = [(0.010, 0.016, 90), (0.006, 0.022, 60), (0.0, DEPTH, 60)]


def outlines(side):
    """The middles of one side's windows and their numbers from the front, without those in the exits."""
    return list(enumerate(openings.WINDOWS_LEFT if side < 0 else openings.WINDOWS_RIGHT, 1))


def window(name, middle, side, into, parent=None, origin=None):
    """One window with its glass, in an opening of the skin (or of an exit) with the same outline."""
    outline = grid.flat(openings.window(middle, side))
    profile = OUTER + SEAL + TRIM
    slots = [0] * len(OUTER) + [1] * len(SEAL) + [2] * len(TRIM)
    frame = sheets.rim("BODY_WINDOW_FRAME_" + name, outline, profile, ["PAINT_WHITE", "RUBBER", "TRIM_LIGHT"], into,
                       parent, slots=slots, origin=origin)
    glass = sheets.panel(grid.flat(openings.window(middle, side, grow=-0.0095)), step=0.13)
    pane = sheets.lay("BODY_WINDOW_GLASS_" + name, glass, "CABIN_WINDOW", into, 0.014, parent=parent, origin=origin)
    return [frame, pane]


def build(into):
    made = []
    for side, letter in ((-1, "L"), (1, "R")):
        for number, middle in outlines(side):
            made += window("%d_%s" % (number, letter), middle, side, into)
    return made
