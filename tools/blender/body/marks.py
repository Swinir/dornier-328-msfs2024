"""Everything written or painted on the body: door marks and arrows, exit signs, the frames where rescuers cut, the
type's name and small notices. Places and wordings from the photos named; what could not be read is marked as such."""
import math

from blender import decals
from blender.body import grid, openings, ports, probes, rows, seams, sheets

DARK_RED = (0.36, 0.02, 0.02)  # 010, 013, 015
GREY = (0.16, 0.17, 0.18)      # 005
UP = (0.0, 0.0, 1.0)
REGISTRATION = {"back": 16.10, "up": 0.10, "size": (1.40, 0.35)}    # metres
LEGS = ((-0.010, 0.028), (0.023, 0.028), (0.021, 0.008), (0.010, 0.005), (0.018, -0.028), (0.008, -0.028),
        (-0.001, 0.000), (-0.022, -0.029), (-0.032, -0.022), (-0.010, 0.008))  # 005, allowing for the skin's slope


def text(name, words, height, back, z, side, into, colour=DARK_RED, parent=None):
    """Words on the skin, their middle at a distance behind the nose and a height."""
    place = sheets.at(back, z, side)
    point, out = sheets.spot(place)
    return decals.label("BODY_TEXT_" + name, words, height, point, out, UP, rows.exact(place), into, colour=colour,
                        parent=parent)


def paint(name, back, z, side, shapes, into, material="RED", parent=None):
    """Painted shapes: outlines in metres on the skin, (rearwards, upwards) from a middle."""
    faces = []
    for shape in shapes:
        faces += sheets.panel(ports.patch(back, z, side, openings.fine(shape, 0.05)), step=0.05)
    origin = parent.matrix_world.translation if parent else None
    made = sheets.lay("BODY_MARK_" + name, faces, material, into, -0.0005, parent=parent, origin=origin)
    made["detail"] = 1
    return made


def arrow(middle, radius, first, last, wide=0.012, steps=10):
    """A bent arrow as one outline: angles in degrees, 0 rearwards and 90 up."""
    def on(far, angle):
        turn = math.radians(angle)
        return middle[0] + far * math.cos(turn), middle[1] + far * math.sin(turn)
    way = math.copysign(1.0, last - first)
    head = math.degrees(0.045 / radius) * way
    neck = [first + (last - head - first) * i / steps for i in range(steps + 1)]
    outer, inner = [on(radius + wide / 2, a) for a in neck], [on(radius - wide / 2, a) for a in reversed(neck)]
    return outer + [on(radius + wide * 1.5, neck[-1]), on(radius, last), on(radius - wide * 1.5, neck[-1])] + inner


def _doors(things, into):
    """The marks on doors and exits move with them."""
    leaves = {name: things["BODY_DOOR_" + name] for name in openings.DOORS}

    def words(name, tag, what, height, back, z, colour=DARK_RED):
        side = openings.DOORS[name][0]
        text("%s_%s" % (name, tag), what, height, back, z, side, into, colour, leaves[name])

    def bend(name, back, z, *shape):
        paint(name + "_ARROW", back, z, openings.DOORS[name][0], [arrow((0.0, 0.0), *shape)], into, parent=leaves[name])

    def tick(name, back, z):
        line = [(-0.019, 0.042), (-0.015, 0.042), (0.017, -0.042), (0.013, -0.042)]
        paint(name + "_TICK", back, z, openings.DOORS[name][0], [line], into, "PLASTIC_GREY", leaves[name])
    words("ENTRANCE", "OPEN", "OPEN", 0.045, 3.795, -0.410)    # 005, 010, 013, 015
    bend("ENTRANCE", 3.900, -0.610, 0.195, 12, 84)             # from the handle's end up to the word, 010
    bend("CARGO", 14.180, -0.640, 0.235, 14, 88)               # 005, 008, 013, 015
    tick("ENTRANCE", 3.880, -0.350)                            # where the open handle points, 005, 010
    tick("CARGO", 14.138, -0.337)                              # 005
    # Two lines are seen there (005, 020) but cannot be read: this wording is a guess.
    words("CARGO", "NOTE", "CHECK HANDLE\nFLUSH AND LOCKED", 0.014, 14.480, -0.850, GREY)
    bend("SERVICE", 12.500, -0.660, 0.260, 22, 100)            # 001, 006, 009
    for name, back in (("EXIT_LEFT", 10.465), ("EXIT_RIGHT", 3.885)):
        words(name, "EXIT", "EXIT", 0.040, back, 0.258)        # 020 left, 019 right
    words("EXIT_LEFT", "OPEN", "OPEN", 0.030, 10.355, -0.462)  # 005, 013
    words("EXIT_RIGHT", "OPEN", "OPEN", 0.030, 3.810, -0.462)  # 001
    bend("EXIT_LEFT", 10.430, -0.380, 0.082, 0, -80)            # 005, 013
    bend("EXIT_RIGHT", 3.885, -0.380, 0.082, 0, -80)           # 001, 006, 009


def _bands(things, into):
    """The grey bands that show where the exits are: on the entrance and the service door inside the gap, round the two
    window exits outside it (005, 009, 010, 013, 015: aircraft of three airlines). The baggage door has none."""
    for name, outer, inner in (("ENTRANCE", -0.007, -0.052), ("SERVICE", -0.007, -0.052), ("EXIT_LEFT", 0.040, 0.003),
                               ("EXIT_RIGHT", 0.040, 0.003)):
        lines = [grid.flat(openings.door(name, grow=by)) for by in (outer, inner)]
        leaf = things["BODY_DOOR_" + name] if outer < 0 else None
        origin = leaf.matrix_world.translation if leaf else None
        ground = rows.Ground([leaf] if leaf else [things["BODY_SKIN_FRONT"], things["BODY_SKIN_REAR"]])
        band = sheets.lay("BODY_MARK_BAND_" + name, sheets.panel(lines[0], [lines[1]], step=0.2), "PAINT_GREY", into,
                          parent=leaf, origin=origin, find=lambda place: ground.over(rows.point(place)))
        band["detail"] = 1


def _cut_here(into):
    """Four corners round the place where the skin may be cut, with the words between them (005, 010, 013, 015, 042)."""
    long, wide = 0.085, 0.014
    corner = ((0, 0), (long, 0), (long, wide), (wide, wide), (wide, long), (0, long))
    for side, letter, front, rear in ((-1, "L", 11.750, 12.265), (1, "R", 10.610, 11.165)):
        top, low, middle = 0.350, -0.510, (front + rear) / 2
        half, tall = (rear - front) / 2, (top - low) / 2
        shapes = [[(x * (half - a), y * (tall - b)) for a, b in corner] for x in (-1, 1) for y in (-1, 1)]
        paint("CUT_HERE_" + letter, middle, (top + low) / 2, side, shapes, into, "LINE_YELLOW")
        text("CUT_HERE_" + letter, "CUT HERE\nIN EMERGENCY", 0.036, middle, -0.065, side, into,
             (0.75, 0.42, 0.01))  # yellow as on D-CMHB, to be read on dark paint too; red on most others


def _statics(side, letter, into):
    """The words above the static plates in two lines (013, 015, D-CSNC; 005 has them in one line). The sign like two
    legs stands under the front plate and under the four heads behind the exit (6675060)."""
    for number, (back, z) in enumerate(probes.STATICS, 1):
        name = "STATIC_%d_%s" % (number, letter)
        text(name, "STATIC\nPORTS", 0.009, back - 0.030, z + 0.055, side, into, GREY)
        for system, along, high in (("1", -0.013, 0.019), ("2", -0.028, -0.021)):  # seen on 005; which is which: guess
            text(name + "_S" + system, "S " + system, 0.008, back + along, z + high, side, into, GREY)
    back, z = probes.STATICS[0]
    paint("LEGS_" + letter, back - 0.025, z - 0.115, side, [LEGS], into, "BLACK")
    paint("LEGS_REAR_" + letter, 11.350 if side < 0 else 11.305, -0.660, side, [LEGS], into, "PAINT_GREY")


def _power(into):
    """On the lid of the external power socket: its voltage and the sign for earth (005)."""
    back, z = probes.POWER
    text("POWER", "28 V DC", 0.011, back, z + 0.027, -1, into, GREY)
    bars = ((0.004, 0.011, -0.004), (0.050, -0.002, -0.008), (0.034, -0.015, -0.021), (0.016, -0.025, -0.030))
    shapes = [[(-wide / 2, low), (wide / 2, low), (wide / 2, high), (-wide / 2, high)] for wide, high, low in bars]
    paint("POWER_EARTH", back, z, -1, shapes, into, "BLACK")


def _hatch(into, skin):
    """The red line round the roof hatch (005, 008, 009, 013, 015)."""
    ground = rows.Ground([skin])
    faces = sheets.panel(seams.roof_hatch(0.045), [seams.roof_hatch(0.030)], step=0.05)
    made = sheets.lay("BODY_MARK_ROOF_HATCH", faces, "RED", into, find=lambda place: ground.over(rows.point(place)))
    made["detail"] = 1


def _registration(side, letter, into):
    """The empty piece on which the simulator writes the registration that its user has chosen: tools/model/panel_cfg.py.
    Marks stand on the rear of the body on photos of several operators; the exact place and size are an estimate."""
    place = sheets.at(REGISTRATION["back"], REGISTRATION["up"], side)
    point, out = sheets.spot(place)
    wide, high = REGISTRATION["size"]
    ground = rows.exact(place, reach=wide / 2 + 0.05)
    decals.patch("BODY_REGISTRATION_" + letter, wide, high, point, out, UP, ground, into, "DECAL_REGISTRATION")


def build(into):
    things = {thing.name: thing for thing in into.all_objects}
    _doors(things, into)
    _bands(things, into)
    _cut_here(into)
    _hatch(into, things["BODY_SKIN_FRONT"])
    _power(into)
    for side, letter in ((-1, "L"), (1, "R")):
        text("TYPE_" + letter, "Dornier 328", 0.052, 3.180, -0.120, side, into, GREY)  # 005, 010, 001, 009
        _statics(side, letter, into)
        _registration(side, letter, into)
        text("AOA_" + letter, "AOA %sH" % letter, 0.017, 1.945, -0.345, side, into, GREY)  # left: two photos
        text("RADOME_" + letter, "DO NOT PAINT", 0.012, 0.330, -0.850, side, into, GREY)  # right side of D-CSNC
    # Numbers: T3 (left, upper) and T2 (right) are seen, T1 is the one that is left over.
    for (x, y, z), number in zip(probes.PITOTS, "312"):
        side, tag = math.copysign(1, x), "PROBE_" + number
        ring = [[(far * math.cos(a), far * math.sin(a)) for far, turns in ((0.087, angles), (0.064, angles[::-1]))
                 for a in turns] for angles in ([math.radians(quarter * 90 + 8 + k * 14.8) for k in range(6)]
                                                for quarter in range(4))]
        paint(tag, -y, z, side, ring, into)
        text(tag, "T" + number, 0.016, -y, z + 0.112, side, into)
        text(tag + "_HOT", "CAUTION HOT", 0.013, -y - 0.200, z + 0.015, side, into)
