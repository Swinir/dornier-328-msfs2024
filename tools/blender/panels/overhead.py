"""The overhead panel: its box, plates, painted lines and everything the overhead_ tables list."""
from blender.panels import buttons, fasteners, fire, overhead_front, overhead_middle, overhead_sides, paints, screens
from blender.panels.board import Board, make
from blender.panels.kinds import KINDS, lay_out
from blender.panels.legends import MM
from blender.panels.painted import arc, crescent, double_key, turn_arrows
from blender.panels.places import OVERHEAD, OVERHEAD_HALF, OVERHEAD_LENGTH, OVERHEAD_SEAM, STRIP, STRIP_LENGTH
from blender.panels.solids import block, flat, loft, prism, rect

RAISED = 0.0025
DEEP = 0.032                # of the box over the panel; it stays 60 mm inside the skin
PAINT = {"white": paints.WHITE, "red": paints.LINE_RED, "green": paints.GREEN}
NARROW = OVERHEAD_HALF - 0.008                               # half the strip's rear edge


def build(into):
    """The overhead panel: its box, its plates and every control in the tables."""
    KINDS["fire"] = fire.fire
    box(into)
    strip = Board("PANELS_OVERHEAD_FRONT", STRIP.moved(0, 0, RAISED), into)
    edge = [(OVERHEAD_SEAM, 0.0), (NARROW, STRIP_LENGTH - 0.0010), (-NARROW, STRIP_LENGTH - 0.0010),
            (-OVERHEAD_SEAM, 0.0)]
    strip.fix(prism(edge, -RAISED, 0.0, paints.BLUE, 0.0010))
    fill(strip, overhead_front, ("ENGINE", "LIGHTS", "DIMMERS"))
    for u, v in overhead_front.KEYS:
        double_key(strip, u * MM, v * MM, "PFD", "MFD")
    strip.finish()
    rest = Board("PANELS_OVERHEAD_REAR", OVERHEAD.moved(0, 0, RAISED), into)
    middle, sides = overhead_middle, overhead_sides
    for left, right, front, back in middle.PLATES + sides.PLATES:
        front, back = max(front, 1.0), min(back, OVERHEAD_LENGTH / MM - 0.5)
        rest.fix(block((right - left) * MM, (back - front) * MM, -RAISED, 0.0, paints.BLUE, 0.0010, 0.0010),
                 (left + right) / 2 * MM, (front + back) / 2 * MM)
    fill(rest, middle, middle.PAGES)
    fill(rest, sides, sides.PAGES)
    turn_arrows(rest, 0.097, 0.1872, 0.0190, 0, 72)
    rest.fix(arc(0.0186, 0.0016, -25, 25, paints.WHITE, 5), 0.097, 0.1872)
    rest.fix(arc(0.0180, 0.0040, -138, -130, paints.WHITE, 1), 0.097, 0.1872)      # the stop for automatic control
    rest.fix(arc(0.0118, (0.0006, 0.0042), 185, 282, paints.WHITE), 0.003, 0.2415)       # of the middle dimmer
    rest.fix(block(0.0300, 0.0045, 0.0, 0.0010, paints.METAL, 0.0003), 0.003, 0.1880)
    rest.fix(buttons.outline(0.0400, 0.0125), 0.0455, 0.2140)
    rest.text("IN FLIGHT DO NOT\nRETURN TO AUTO\nIF MAN WAS SELECTED", 0.0455, 0.2140, 0.0022)
    windows(rest)
    recorder(rest)
    rest.finish()


def fill(board, table, groups):
    """Puts the controls of a table's groups, its titles, lines and fasteners on a board."""
    for group in groups:
        rows = getattr(table, group)
        lay_out(board, rows, table.PAGES[group])
        for _, _, u, v, row in rows:
            if "arc" in row:
                crescent(board, u * MM, v * MM, row["arc"], row["make"]["radius"])
    for words, u, v, height in table.TITLES:
        board.text(words, u * MM, v * MM, height * MM)
    for places, paint, width, dashed in table.LINES:
        places = [(u * MM, v * MM) for u, v in places]
        if dashed:
            board.dashes(places[0], places[1], width * MM, PAINT[paint])
        elif paint == "bus":                                 # two thin lines close together
            for shift in (-0.0010, 0.0010):
                board.line([(u, v + shift) for u, v in places], 0.0012, paints.WHITE)
        else:
            board.line(places, width * MM, PAINT[paint])
    for left, low, right, high in table.FRAMES:
        board.fix(buttons.outline((right - left) * MM, (high - low) * MM), (left + right) / 2 * MM,
                  (low + high) / 2 * MM)
    for i, (u, v) in enumerate(table.FASTENERS):
        board.fix(fasteners.dzus(20 + 37 * i), u * MM, v * MM, small=True)


def windows(board):
    """The voltmeters' and the landing elevation's number windows and the arrows of the painted lines."""
    for name, u, v, wide, high in overhead_middle.WINDOWS:
        board.fix(buttons.display(wide * MM - 0.005, high * MM - 0.005), u * MM, v * MM)
        board.fix(flat(rect(wide * MM - 0.005, high * MM - 0.005), 0.0004, paints.KNOB), u * MM, v * MM)
        material, share = overhead_middle.PICTURES[name]
        screens.face("PANELS_WINDOW_" + name, material, rect(wide * MM - 0.005, high * MM - 0.005),
                     board.frame.moved(u * MM, v * MM, 0.0010), board.into, share)
    for u, v, turn in overhead_middle.ARROWS + overhead_sides.ARROWS:
        board.fix(prism([(0.0014, -0.0020), (0.0, 0.0020), (-0.0014, -0.0020)], 0.0, 0.0003, paints.WHITE), u * MM,
                  v * MM, spin=-turn)


def recorder(board):
    """The grille of the loudspeaker, the voice recorder's round meter and its headset jack."""
    (left, back), (middle, up), (right, front) = overhead_sides.GRILLE, overhead_sides.GAUGE, overhead_sides.JACK
    board.fix(fasteners.microphone(0.0190), left * MM, back * MM)
    board.fix(fasteners.socket(), right * MM, front * MM)
    u, v = middle * MM, up * MM
    board.fix(fasteners.meter(0.0175), u, v)
    board.fix(arc(0.0085, 0.0035, -52, 52, paints.WHITE, 8), u, v - 0.0030, 0.0004)
    board.fix(prism(rect(0.0006, 0.0115), 0.0004, 0.0008, paints.LINE_RED).moved(0, 0.0055), u, v - 0.0030, spin=38)


def box(into):
    """The sides of the overhead's box and the plate its panels are screwed to."""
    half = [STRIP.at(OVERHEAD_SEAM, 0), STRIP.at(NARROW, STRIP_LENGTH), OVERHEAD.at(OVERHEAD_HALF, 0.004),
            OVERHEAD.at(OVERHEAD_HALF, OVERHEAD_LENGTH)]
    normals = [STRIP.out, STRIP.out, OVERHEAD.out, OVERHEAD.out]
    around = half + [type(p)((-p.x, p.y, p.z)) for p in reversed(half)]
    outs = normals + normals[::-1]
    lift = 0.0010                                            # the box's rim stands a little back from the plates
    rings = [[tuple(p - n * DEEP) for p, n in zip(around, outs)], [tuple(p - n * lift) for p, n in zip(around, outs)]]
    solid, count = loft(rings, paints.BLUE, cap=False), len(around)
    for a, b in ((0, 1), (1, 2), (2, 3)):                    # the face, strip by strip, seen through the joints
        solid.faces.append((count + a, count + b, 2 * count - 1 - b, 2 * count - 1 - a))
        solid.paints.append(paints.KNOB)
    make("PANELS_OVERHEAD_BOX", solid, into)
