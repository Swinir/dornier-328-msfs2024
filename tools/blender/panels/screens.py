"""Screens: the flat faces the simulator draws on, and the units they sit in.

Each face has its own SCREEN_ material and texture coordinates that run from 0 to 1 over what can be seen of it.
"""
from blender import kit
from blender.panels import buttons, fasteners, knobs, paints
from blender.panels.board import Board, write_down
from blender.panels.kinds import lay_out
from blender.panels.solids import block, level, loft, rect, ring, prism

MM = 0.001
UNIT_WIDE, UNIT_HIGH = 0.178, 0.238     # the tube part is 7 x 8 inches, the key strip under it 38 mm (photo 035)


def face(name, material, outline, frame, into, share=(0.0, 1.0)):
    """A flat screen over an outline round the frame's origin; `share` is the part of the picture's width it shows."""
    across, up = [point[0] for point in outline], [point[1] for point in outline]
    low, wide, foot, high = min(across), max(across) - min(across), min(up), max(up) - min(up)
    made = kit.mesh(name, level(outline, 0.0), [tuple(range(len(outline)))], material, into,
                    uv=[(share[0] + (share[1] - share[0]) * (u - low) / wide, (v - foot) / high)
                        for u, v in outline])
    made.matrix_basis = frame.matrix()
    return made


def moved(outline, u, v):
    """The outline at another place."""
    return [(x + u, y + v) for x, y in outline]


def hollow(outer, rim, visible, low, high, deep, paint, bevel=0.0010):
    """A unit's front: a frame whose inside slopes down from `rim` at the front to the edge of the glass."""
    rings = [level(outer, low), level(outer, high - bevel)]
    if bevel:
        inside = [(x * (1 - bevel / 0.09), y + (bevel if y < -0.1 else -bevel)) for x, y in outer]
        rings.append(level(inside, high))
    rings += [level(rim, high), level(visible, deep)]
    return loft(rings, [paint] * (len(rings) - 2) + [paints.KNOB], cap=False)


def big_screen(name, u, frame, into, keys):
    """One of the five displays: `frame` has v = 0 at the bezel's upper edge."""
    board = Board("PANELS_UNIT_" + name, frame.moved(u, 0, 0), into)
    outer = moved(rect(UNIT_WIDE, UNIT_HIGH, 0.006, 4), 0, -UNIT_HIGH / 2)
    rim = moved(rect(0.161, 0.185, 0.010, 4), 0, -0.1045)
    glass = rect(0.146, 0.179, 0.007, 4)
    board.still += hollow(outer, rim, moved(glass, 0, -0.1045), 0.0, 0.0110, 0.0050, paints.DARK)
    face("PANELS_SCREEN_" + name, "SCREEN_" + name, glass, frame.moved(u, -0.1045, 0.0050), into)
    top = Board("PANELS_KEYS_" + name, frame.moved(u, 0, 0.0110), into)
    for side in (-1, 1):
        top.fix(fasteners.screw(0.0030, 20 * side), side * 0.083, -0.219, small=True)
    if keys:
        strip(top, name)
    top.finish()
    board.finish()


def strip(top, name):
    """The six keys and the brightness knob under a display (photo 035). Their words are drawn on the screen."""
    marks = ["<", "I", "I", "I", "I", "I"]                  # an upright white bar, not a figure
    table = [("%s_KEY_%d" % (name, i), "key", u, -217, {"shape": (15, 11), "face": mark, "size": 5.0,
                                                          "says": "menu key %d" % (i + 1)})
             for i, (u, mark) in enumerate(zip((-62, -40, -21, -1, 18, 37), marks))]
    table.append((name + "_KNOB", "dial", 66, -217, {"shape": "plain", "make": {"paint": paints.KNOB}, "endless": True,
                                                       "says": "menu setting"}))
    lay_out(top, table)
    for u in (-51, -30.5, -11, 8.5, 27.5, 47):
        top.fix(buttons.key(0.0016, 0.020, 0.0050, paints.GREY), u * MM, -0.212)
    for u in (-40, -21, -1, 18, 37):                         # the white tick between each key and the screen
        top.fix(block(0.0008, 0.0065, 0.0, 0.0002, paints.WHITE), u * MM, -0.2045)
    top.fix(fasteners.lathe([(0.0022, 0), (0.0022, 0.0006), (0.0014, 0.0010)], paints.WHITE, 10), 0.078, -0.199)


def clock(side, u, v, frame, into):
    """The eight-sided chronometer in the glareshield. A Davtron clock of about 55 mm (photo 036)."""
    number = "1" if side == "L" else "2"
    board = Board("PANELS_CLOCK_" + side, frame.moved(u, v, 0), into)
    outer, rim = rect(0.055, 0.055, 0.013, 1), rect(0.044, 0.022, 0.0020, 1)
    board.still += ring(outer, moved(rim, 0, 0.004), 0.0, 0.0070, paints.KNOB, 0.0012)
    face("PANELS_SCREEN_CLOCK" + number, "SCREEN_CLOCK" + number, moved(rim, 0, 0.0), frame.moved(u, v + 0.004, 0.0040),
         into)
    front = Board("PANELS_CLOCK_FRONT_" + side, frame.moved(u, v, 0.0070), into)
    front.text("CHRONOMETER", 0, 0.0185, 0.0020)
    lay_out(front, [("CLOCK_MODE_" + side, "push", -13, -14.5, {"label": "MODE", "at": (0, -7), "size": 1.7,
                                                                "radius": 2.6, "high": 4}),
                    ("CLOCK_RESET_" + side, "push", 0, -14.5, {"label": "RESET", "at": (0, -7), "size": 1.7,
                                                               "radius": 2.6, "high": 4}),
                    ("CLOCK_START_" + side, "push", 13, -14.5, {"label": "START\nSTOP", "at": (0, -7.5), "size": 1.4,
                                                                "radius": 2.6, "high": 4})])
    for du, dv in ((-21, 18), (21, 18)):
        front.fix(fasteners.screw(0.0020), du * MM, dv * MM, small=True)
    front.finish()
    board.finish()


def needle(name, frame, into, length, clip, turn, label):
    """A pointer on its hub; the clip turns it over the whole scale."""
    outline = [(0.0009, -0.004), (0.0009, length * 0.7), (0.0, length), (-0.0009, length * 0.7), (-0.0009, -0.004)]
    board = Board(name, frame, into)
    made = board.thing(name, prism(outline, 0.0010, 0.0014, paints.WHITE) + knobs.lathe(
        [(0.0024, 0.0004), (0.0024, 0.0020), (0.0016, 0.0024)], paints.KNOB, 12), 0, 0)
    keys = [[100 * i / 8, {"turn": ((0, 0, 1), -turn * i / 8)}] for i in range(9)]
    kit.moves(made, clip, keys)
    write_down(clip, made, "needle", label, {"start of the scale": 0, "end of the scale": 100})
