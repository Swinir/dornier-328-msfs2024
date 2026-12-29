"""Toggles, rockers and the covers that guard them. The part that stays and the part that moves are separate solids;
a moving part turns round the origin of its own axes."""
from blender.panels import paints
from blender.panels.solids import Solid, block, circle, lathe, level, loft, prism, rect, ring, total, tube


def toggle_base():
    """The nut and bush of a toggle inside its painted oval."""
    nut = lathe([(0.0062, 0.0), (0.0062, 0.0016), (0.0056, 0.0021)], paints.KNOB, 6)
    bush = lathe([(0.0045, 0.0021), (0.0045, 0.0046), (0.0036, 0.0052), (0.0030, 0.0040)], paints.METAL, 14)
    return nut + bush


def toggle_bat(length=0.0195, head="bat"):
    """The lever: `bat`, `bar` (the wide head of the landing lights) or `big` (the head of the emergency lights)."""
    shaft = [(0.0017, 0.0), (0.0019, 0.0060), (0.0028, length - 0.004), (0.0029, length - 0.0015), (0.0018, length)]
    solid = lathe(shaft, paints.KNOB, 12)
    if head == "bar":
        solid = solid + block(0.0200, 0.0065, length - 0.001, length + 0.0055, paints.KNOB, 0.0008, 0.0014, True)
    if head == "big":
        solid = solid + lathe([(0.0030, length - 0.002), (0.0046, length), (0.0046, length + 0.0090),
                               (0.0038, length + 0.0105)], paints.KNOB, 16)
    return solid


def striped_cover(width=0.0165, height=0.0240, deep=0.0150, cheeks=(-1, 1)):
    """The hinged cover over a toggle: grey at the hinge, yellow and black over the lever. It hangs from its hinge:
    the origin is at the hinge, the cover runs down from there. `cheeks` are the sides that are closed."""
    solid = Solid()
    for way in cheeks:
        cheek = prism([(0.0, 0.0), (-deep * 0.35, 0.0), (-deep, -height * 0.45), (0.0, -height * 0.45)],
                      -0.0006, 0.0006, paints.GREY, 0.0, True)
        solid = solid + cheek.turned("Y", 90).moved(way * (width / 2 - 0.0006))
    top = block(width - 0.0006, height * 0.42, 0.0, 0.0012, paints.GREY, 0.0004, 0.0, True).turned("X", 25)
    solid = solid + top.moved(0, -height * 0.20, deep * 0.62)
    count, gap = 7, 0.0036                                  # the lever comes out through a slit between the stripes
    slope = height * 0.60 / count
    for i in range(count):
        paint = paints.YELLOW if i % 2 == 0 else paints.KNOB
        for left, right in ((-width / 2, -gap), (gap, width / 2)):
            tops = [-height * 0.42 - i * slope + slope * 1.6 * (x / width + 0.5) for x in (left, right)]
            outline = [(right, tops[1] - slope), (right, tops[1]), (left, tops[0]), (left, tops[0] - slope)]
            solid = solid + prism(outline, deep * 0.84, deep * 0.84 + 0.0010, paint, 0.0, True)
    return solid + tube([(-width * 0.55, 0, 0.0030), (width * 0.55, 0, 0.0030)], 0.0012, paints.METAL, 8)


def wire_guard(width=0.0250, height=0.0250, paint=paints.RED):
    """The red guard over a push button: a frame with a cross, a spring hinge at its top edge and a lifting tab
    (photos 035 and 036). The origin is at the hinge, the guard runs down from there."""
    outer, inside = rect(width, height, 0.0030), rect(width - 0.0052, height - 0.0060, 0.0014)
    parts = [ring(outer, inside, 0.0046, 0.0072, paint, 0.0005).moved(0, -height / 2)]
    parts.append(ring(outer, inside, 0.0046, 0.0047, paint).turned("Y", 180).moved(0, -height / 2, 0.0092))
    parts.append(block(0.0014, height - 0.0060, 0.0050, 0.0070, paint, 0.0003, 0.0, True).moved(0, -height / 2))
    parts.append(block(width - 0.0052, 0.0014, 0.0052, 0.0068, paint, 0.0003, 0.0, True).moved(0, -height / 2))
    parts.append(block(width * 0.55, 0.0060, 0.0048, 0.0066, paint, 0.0004, 0.0012, True).moved(0, -height - 0.0022))
    parts.append(tube([(-width * 0.46, 0, 0.0040), (width * 0.46, 0, 0.0040)], 0.0021, paint, 10))
    parts.append(tube([(-width * 0.30, 0, 0.0066), (width * 0.30, 0, 0.0066)], 0.0012, paints.METAL, 8))
    return total(parts)


def fire_guard(width=0.0560, height=0.0460):
    """The clear cover over a fire button, in a red frame, hinged at its top edge. Returns the frame and the pane."""
    outer, inside = rect(width, height, 0.0050), rect(width - 0.0080, height - 0.0080, 0.0030)
    frame = ring(outer, inside, 0.0110, 0.0140, paints.RED, 0.0006).moved(0, -height / 2)
    frame = frame + ring(outer, inside, 0.0, 0.0001, paints.RED).turned("Y", 180).moved(0, -height / 2, 0.0110)
    frame = frame + block(0.0140, 0.0080, 0.0113, 0.0130, paints.RED, 0.0005, 0.0030, True).moved(0, -height - 0.0025)
    frame = frame + tube([(-width * 0.4, 0, 0.0115), (width * 0.4, 0, 0.0115)], 0.0022, paints.RED, 10)
    pane = block(width - 0.0079, height - 0.0079, 0.0122, 0.0130, paints.GLASS, 0.0, 0.0030, True)
    return frame, pane.moved(0, -height / 2)


def rocker_base(width=0.0260, height=0.0230):
    """The ears and bezel round a split trim rocker."""
    outer, inside = rect(width, height, 0.0030), rect(width - 0.0050, height - 0.0040, 0.0012)
    frame = ring(outer, inside, 0.0, 0.0040, paints.KNOB, 0.0008)
    ears = [lathe([(0.0042, 0.0), (0.0042, 0.0024), (0.0036, 0.0030)], paints.KNOB,
                  14).moved(way * (width / 2 + 0.0015))
            for way in (-1, 1)]
    screws = [lathe([(0.0022, 0.0030), (0.0022, 0.0036), (0.0012, 0.0042)], paints.METAL, 10).moved(
        way * (width / 2 + 0.0024)) for way in (-1, 1)]
    return total([frame] + ears + screws)


def rocker(width=0.0100, height=0.0180, across=False):
    """One half of a split trim switch, hollow in the middle with two grip dots. The origin is its hinge."""
    line = []
    for i in range(9):
        y = -height / 2 + height * i / 8
        line.append((y, 0.0060 + 0.0042 * (2 * y / height) ** 2))
    side = [(0.0, 0.0), (-height / 2, 0.0020)] + line + [(height / 2, 0.0020)]
    solid = loft([[(-width / 2, y, z) for y, z in side], [(width / 2, y, z) for y, z in side]], paints.KNOB, True, True)
    dots = [lathe([(0.0011, 0.0), (0.0011, 0.0005)], paints.GREY, 8).moved(0, y, 0.0062) for y in (-0.0030, 0.0030)]
    solid = total([solid] + dots)
    return solid.turned("Z", 90) if across else solid


def push(radius=0.0036, height=0.0075, paint=paints.KNOB):
    """A small round push button, and the collar it moves in."""
    collar = ring(circle(radius * 1.75, 16), circle(radius * 1.08, 16), 0.0, 0.0022, paints.METAL, 0.0005)
    cap = lathe([(radius, -0.002), (radius, height - 0.0008), (radius * 0.8, height)], paint, 16)
    return collar, cap


def oval(radius=0.0085, width=0.0005):
    """The painted circle round a toggle."""
    outer, inside = circle(radius, 28), circle(radius - width, 28)
    return loft([level(outer, 0.0), level(outer, 0.0002), level(inside, 0.0002)], paints.WHITE, cap=False)
