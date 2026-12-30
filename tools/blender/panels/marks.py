"""The lettering and the coloured marks on the lever drum (photo 031, turboprop; AOM 2, PDF page 326)."""
from blender.panels import arcs, paints
from blender.panels.board import make
from blender.panels.levers import FLAPS, cheek


def stripes(centre, narrow, wide, start, end, count):
    """A wedge of red and white stripes that grows towards one end."""
    solid = arcs.Solid()
    for i in range(count):
        halves = [(narrow + (wide - narrow) * (i + part) / count) / 2 for part in (0, 1)]
        one, other = (start + (end - start) * (i + part) / count for part in (0, 1))
        solid = solid + arcs.strip(centre - halves[1], centre + halves[1], one, other,
                                   paints.RED if i % 2 == 0 else paints.WHITE, 0.0003,
                                   (centre - halves[0], centre + halves[0]))
    return solid


def line(x, degrees, paint, wide=0.0110, thick=0.20):
    """A painted line across the drum at one angle."""
    return arcs.strip(x - wide / 2, x + wide / 2, degrees - thick, degrees + thick, paint, 0.0003)


def build(into):
    """All lines, arcs and words on the drum."""
    words, solid = [], arcs.Solid()
    for way in (-1, 1):                                     # both sides of the power levers, whose middle is -65.5
        def at(far):
            return -0.0655 + way * far
        solid = solid + arcs.strip(at(0.0395) - 0.003, at(0.0395) + 0.003, -2.4, 0.2, paints.LIGHT_BLUE, 0.0003)
        solid = solid + stripes(at(0.0395), 0.0060, 0.0125, 12.8, 26.2, 15)
        solid = solid + line(at(0.0515), 12.6, paints.LIGHT_BLUE) + line(at(0.0530), 19.4, paints.GREEN)
        words += [("NORM\nT/O", at(0.0525), -1.2, 0.0030), ("FI", at(0.0530), 11.5, 0.0032),
                  ("GI", at(0.0545), 18.2, 0.0032),
                  ("R", at(0.0545), 21.6, 0.0036), ("E", at(0.0545), 23.4, 0.0036), ("V", at(0.0545), 25.2, 0.0036)]
        words += [(letter, -0.0655 + way * 0.0125, -2.6 + 2.5 * i, 0.0036) for i, letter in enumerate("POWER")]
    words += [("ON", -0.0655, 12.6, 0.0036), ("GUST LOCK", -0.0655, 14.3, 0.0040)]
    words += [(letter, 0.034, -2.6 + 2.75 * i, 0.0036) for i, letter in enumerate("CONDITION")]
    for way in (-1, 1):
        def beside(far):
            return 0.034 + way * far
        solid = solid + arcs.strip(beside(0.0260) - 0.0024, beside(0.0260) + 0.0024, 2.1, 7.8, paints.LIGHT_BLUE,
                                   0.0003)
        solid = solid + line(beside(0.0330), 16.2, paints.WHITE) + line(beside(0.0330), 22.1, paints.WHITE)
        solid = solid + line(beside(0.0330), 28.1, paints.WHITE, 0.0130)
        words += [("HIGH\nTAXI", beside(0.0355), 5.0, 0.0032), ("MIN", beside(0.0330), 15.1, 0.0032),
                  ("FEA", beside(0.0370), 21.0, 0.0032),
                  ("FUEL", beside(0.0330), 26.8, 0.0034),
                  ("OFF", beside(0.0330), 29.4, 0.0034)]
    solid = solid + stripes(0.0905, 0.0040, 0.0100, -3.9, 0.6, 9)
    for way in (-1, 1):
        solid = solid + line(0.105 + way * 0.0105, 3.0, paints.WHITE,
                             0.0030) + line(0.105 + way * 0.0105, 6.1, paints.WHITE,
                                                                                     0.0030)
        words += [("MAX", 0.105 + way * 0.0185, 3.0, 0.0030), ("PARK", 0.105 + way * 0.0200, 6.1, 0.0030)]
    for number, angle in FLAPS.items():
        words += [(number, x, angle, 0.0034, cheek(angle) + 0.0002) for x in (0.0827, 0.1433)]
    words.append(("FLAPS", 0.113, 37.0, 0.0045, -0.038))
    for i, (text, x, degrees, height, *above) in enumerate(words):
        arcs.text("PANELS_DRUM_TEXT_%02d" % (i + 1), text, x, degrees, height, into, above=above[0] if above else 0.0)
    make("PANELS_DRUM_MARKS", solid, into, matrix=arcs.matrix())
