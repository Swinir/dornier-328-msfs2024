"""The fixed part of the wing, in one closed piece from tip to tip: skin, de-ice boots, tips, and the hollows in which
the flaps and ailerons lie."""
from blender.wing import layout, shape
from blender.wing.layout import on, spread
from blender.wing.sheet import Sheet

RAISED = 0.0012                      # the de-ice boots lie this much over the skin
BOOT_TOP, BOOT_BOTTOM = 0.125, 0.11  # their width as a share of the chord: photos 009, 010, 015, 090
BOOT_TIP = 0.10                      # their width along the raked tip in metres (photo 094)
BOOTS = ((0.6, 3.0), (4.06, shape.HALF_SPAN))  # from, to: they stop at the nacelle (photos 090, 094)
LIP = 0.010                          # thickness of the skin's edge over the flap's hollow
ENDS = (0.935, layout.FLAP[1], layout.AILERON[1])
STATIONS = (0, 0.6, 0.935, 1.1, 1.3, 1.5, 1.68, 2.35, 3.0, 3.518, 4.06, 4.127, 4.9, 5.7, 6.3, 6.82, 7.6, 8.4, 9.0,
            9.265, 9.338, 9.42, 9.5, 9.6, 9.72, 9.85, 9.97, 10.1, 10.2, 10.28, 10.36, 10.43, 10.47, 10.488)


def boot_edge(x, upper):
    """The share of the chord where the boot ends."""
    chord = shape.trailing(x) - shape.leading(x)
    wide = (BOOT_TOP if upper else BOOT_BOTTOM) * chord
    if x > shape.TIP_JOINT:
        start = (BOOT_TOP if upper else BOOT_BOTTOM) * (shape.trailing(9.265) - shape.leading(9.265))
        wide = start + (BOOT_TIP - start) * min(1.0, (x - shape.TIP_JOINT) / 0.35)
    share = low = 0.0
    high = 0.29
    if x < shape.GLOVE[1]:           # the nose is drawn forward there: find the same width on the real skin
        front = -shape.surface(x, 0.0)[1]
        for _ in range(30):
            share = (low + high) / 2
            low, high = (share, high) if -shape.surface(x, share, upper)[1] - front < wide else (low, share)
        return share
    return min(wide / chord, 0.8 * rear_share(x, upper))


def rear_share(x, upper):
    """Where the front skin ends and the flap's or aileron's part of the wing begins; on the tip it only runs on."""
    last = min(x, layout.AILERON[1])
    share = layout.share_for(last, layout.SKIN_END, upper)
    return share + (0.70 - share) * (x - last) / (shape.HALF_SPAN - layout.AILERON[1])


def edge_share(x, upper):
    """The skin's end in front of the aileron, and the same line run on over the tip."""
    last = min(x, layout.AILERON[1])
    share = layout.share_for(last, layout.AILERON_CUT.edge(max(last, layout.AILERON[0])), upper)
    return share + (0.82 - share) * (x - last) / (shape.HALF_SPAN - layout.AILERON[1])


def skin_shares(x, upper):
    """The places between the boot and SKIN_END; rows of rivets use the same ones, so they lie on the faces."""
    return spread(boot_edge(x, upper), rear_share(x, upper), 18, 1.15)


def front(x, upper, boot):
    """The skin from the leading edge to SKIN_END: seven steps of boot, its step down, and the painted skin."""
    edge = boot_edge(x, upper)
    line = []
    for share in spread(0, edge, 7, 1.7):
        place, out = shape.surface(x, share, upper), shape.facing(x, share, upper)
        if share == 0:
            out = (0, 1, 0)
        line.append(tuple(a + b * (RAISED if boot else 0) for a, b in zip(place, out)))
    return line + [shape.surface(x, share, upper) for share in skin_shares(x, upper)]


def shares(x, upper, first, last, count):
    return [shape.surface(x, share, upper) for share in spread(first, last, count)]


def cove(x):
    """The hollow for the flap, from the upper skin's edge round to the lower one's."""
    top, bottom = ([on(x, layout.SKIN_END, upper), on(x, layout.SKIN_END, upper, LIP),
                    on(x, layout.COVE_WALL, upper, LIP)] for upper in (True, False))
    return top + bottom[::-1]


def rear(x, upper):
    """The skin behind SKIN_END where nothing moves, to the trailing edge."""
    edge = edge_share(x, upper)
    return shares(x, upper, rear_share(x, upper), edge, 2)[:-1] + shares(x, upper, edge, 1.0, 5)


def stations():
    """The sections from the middle to the tip, with whether the boot is on it; two at the ends of a boot."""
    starts, stops = [boot[0] for boot in BOOTS], [boot[1] for boot in BOOTS]
    for x in STATIONS:
        if x in starts:
            yield from ((x, False), (x, True))
        elif x in stops:
            yield from ((x, True), (x, False))
        else:
            yield x, any(low < x < high for low, high in BOOTS)


def half(sheet):
    """One side of the wing on the sheet."""
    rows = list(stations())
    for upper, zone in ((True, "top"), (False, "bottom")):
        lines = [front(x, upper, boot) for x, boot in rows]
        for (_, booted), (_, boots), one, other in zip(rows, rows[1:], lines, lines[1:]):
            boot = "DEICE_BOOT" if booted or boots else "PAINT_WINGS"
            sheet.strip(one[:9], other[:9], boot, zone)
            sheet.strip(one[8:], other[8:], "PAINT_WINGS", zone)
        for low, high in ((0, ENDS[0]), (ENDS[2], shape.HALF_SPAN)):
            sheet.loft([rear(x, upper) for x in STATIONS if low <= x <= high], "PAINT_WINGS", zone)
        sheet.loft([shares(x, upper, rear_share(x, upper), edge_share(x, upper), 2)
                    for x in STATIONS if ENDS[1] <= x <= ENDS[2]], "PAINT_WINGS", zone)
    for low, high in ((0, ENDS[0]), (ENDS[2], shape.HALF_SPAN)):
        sheet.loft([[shape.surface(x, 1.0, True), shape.surface(x, 1.0, False)]
                    for x in STATIONS if low <= x <= high], "PAINT_WHITE")
    sheet.loft([cove(x) for x in STATIONS if ENDS[0] <= x <= ENDS[1]], "PAINT_GREY")
    sheet.loft([layout.AILERON_CUT.cove(x) for x in STATIONS if ENDS[1] <= x <= ENDS[2]], "PAINT_GREY")
    ribs(sheet)


def ribs(sheet):
    """The walls that close the wing at the ends of the flap and the aileron, and at the tip."""
    inner, middle, outer = ENDS
    sheet.add(cove(inner)[::-1] + rear(inner, True) + rear(inner, False)[::-1], "PAINT_WHITE")
    before = [shares(middle, upper, rear_share(middle, upper), edge_share(middle, upper), 2) for upper in (True, False)]
    sheet.add(cove(middle)[::-1] + before[0] + layout.AILERON_CUT.cove(middle) + before[1][::-1], "PAINT_WHITE")
    behind = [rear(outer, upper)[2:] for upper in (True, False)]
    sheet.add(layout.AILERON_CUT.cove(outer)[::-1] + behind[0] + behind[1][::-1], "PAINT_WHITE")
    tip = [front(shape.HALF_SPAN, upper, False) + rear(shape.HALF_SPAN, upper)[1:] for upper in (True, False)]
    sheet.add(tip[0] + tip[1][::-1], "PAINT_WHITE")


def make(into):
    sheet = Sheet()
    for sheet.side in (1, -1):
        half(sheet)
    return sheet.make("WING_FIXED", into, sharp=32)
