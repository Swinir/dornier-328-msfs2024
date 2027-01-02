"""Holes in the skin with something in them: landing lights in the gear fairing, inspection lights, NACA inlets,
a grille and the APU's inlets in the tail. Places come from the solved photos, see .local/parts/skin."""
import math

from mathutils import Vector

from blender.body import grid, openings, sheets, surface
from blender.body.shapes import Pieces

# name: (metres behind the nose, height, side, length, height of the hole, tilt in degrees: front end up)
OVALS = {
    "LANDING_L": (7.21, -1.170, -1, 0.49, 0.178, 5.0),  # laid over 005; also 080, 090
    "LANDING_R": (7.21, -1.170, 1, 0.49, 0.178, 5.0),
    "INSPECT_L": (3.20, -0.260, -1, 0.090, 0.090, 0.0), "INSPECT_R": (3.20, -0.260, 1, 0.090, 0.090, 0.0),  # 010, 009
    "TAIL_ROUND": (18.70, -0.040, 1, 0.150, 0.150, 0.0),  # 080; round and its size by eye from 8634856
    "OUTLET_L": (10.55, -1.410, -1, 0.200, 0.100, 0.0),  # 005: a grille low behind the gear doors
}
# The landing lamp and its recess, metres. The recess is deep enough for the whole lamp; no photo shows the depth.
LAMP_DEEP, LAMP_ALONG, LAMP_UP, LAMP_FOOT = 0.125, 0.060, -0.009, 0.090
EXITS = ("ENTRANCE", "SERVICE", "EXIT_LEFT", "EXIT_RIGHT")  # the emergency exits, all doors but the baggage one
SLOTS = {"TAIL_SLOT": (19.05, 0.115, 1, 0.115, 0.250)}  # 080, 8634856: rounded rectangle, length and height
# name: (front end, height of its middle, side, length, width)
INLETS = {"NACA_L": (6.62, 0.840, -1, 0.42, 0.155), "NACA_R": (6.62, 0.840, 1, 0.42, 0.155),  # 010, 015
          "NACA_SMALL_L": (4.62, 0.900, -1, 0.26, 0.075), "NACA_SMALL_R": (4.62, 0.900, 1, 0.26, 0.075)}  # 005, 010
FLARE = ((0.0, 0.05), (0.2, 0.08), (0.4, 0.16), (0.5, 0.22), (0.6, 0.30), (0.7, 0.38), (0.8, 0.44), (0.9, 0.48),
         (1.0, 0.50))  # a NACA inlet's half width over its length


def metres(back, v):
    """How long one unit of the flat net's second number is on the skin here."""
    around = surface.signed(v)
    side = math.copysign(1.0, around)
    low, high = max(abs(around) - 0.002, 0.0), min(abs(around) + 0.002, 1.0)
    return (surface.place(back, side * high) - surface.place(back, side * low)).length / (high - low)


def patch(back, z, side, points):
    """Flat places from points in metres on the skin: (rearwards, upwards) from a middle at a height. They are reached
    in short steps, as the net's second number runs at another speed under the body than on its side."""
    made = []
    for along, up in points:
        _, v = sheets.at(back, z, side)
        steps = math.ceil(abs(up) / 0.02)
        for _ in range(steps):
            v -= up / steps / metres(back, v) * side
        made.append((back + along, v))
    return made


def oval(back, z, side, long, high, tilt=0.0, steps=32):
    turn = math.radians(tilt)
    points = []
    for step in range(steps):
        a, b = long / 2 * math.cos(math.tau * step / steps), high / 2 * math.sin(math.tau * step / steps)
        points.append((a * math.cos(turn) - b * math.sin(turn), -a * math.sin(turn) + b * math.cos(turn)))
    return patch(back, z, side, points)


def slot(back, z, side, long, high):
    ends = [(-long / 2, -high / 2), (long / 2, -high / 2), (long / 2, high / 2), (-long / 2, high / 2)]
    return patch(back, z, side, openings.fine(openings.rounded(ends, long * 0.4, 4), 0.05))


def naca(front, z, side, long, wide):
    half = [(share * long, width * wide) for share, width in FLARE]
    return patch(front, z, side, half + [(along, -up) for along, up in reversed(half)])


def outlines():
    """All these holes as flat outlines, by name."""
    made = {name: oval(*values) for name, values in OVALS.items()}
    made |= {name: slot(*values) for name, values in SLOTS.items()}
    return made | {name: naca(*values) for name, values in INLETS.items()}


def _hole(name, outline, deep, walls, floor, into):
    """A pocket: a small bevel, straight walls and a floor."""
    profile = [(0, 0, 0), (0.0015, 0.002, 80), (0.0015, 0.010, 90), (0.0015, deep, 90)]
    sheets.rim("BODY_%s_WALL" % name, outline, profile, ["PAINT_BODY", walls], into, slots=[0, 0, 1])
    sheets.lay("BODY_%s_FLOOR" % name, sheets.panel(outline, step=0.15), floor, into, deep)


def _landing(name, outline, into):
    """One lamp behind a clear cover in each fairing (photos 042 and 043 show one lit lamp a side; 005 and 090 the
    oval glass)."""
    back, z, side, long, high, tilt = OVALS[name]
    _hole(name, outline, LAMP_DEEP, "PAINT_GREY", "PAINT_GREY", into)
    inner = oval(back, z, side, long - 0.012, high - 0.012, tilt)
    sheets.lay("BODY_%s_GLASS" % name, sheets.panel(inner, step=0.12), "LAMP_GLASS", into, 0.002)
    sheets.rim("BODY_%s_SEAL" % name, outline, [(0.0010, 0.0020, 0), (0.0075, 0.0025, 0)], "RUBBER", into)
    lamp = _lamp(name, LAMP_ALONG, LAMP_UP, LAMP_FOOT)
    _inside_recess(name, lamp.points, LAMP_DEEP)
    lamp.made("BODY_%s_LAMPS" % name, into, detail=1)


def _lamp(name, along, up, depth):
    """The sealed-beam lamp that looks forwards: its foot `along` metres behind the oval's middle, `up` metres above
    it and `depth` metres under the skin. Its 116 mm across is an estimate, about a PAR 36 lamp."""
    back, z, side = OVALS[name][:3]
    lamp = Pieces()
    foot, out = sheets.spot(patch(back, z, side, [(along, up)])[0], depth)
    beam = (out * 0.45 + Vector((0.0, 1.0, -0.12))).normalized()
    lamp.turned([(0.058, 0.055), (0.053, 0.055), (0.046, 0.035), (0.030, 0.016), (0.011, 0.007), (0.0, 0.007)],
                foot, beam, "REFLECTOR", 20)
    lamp.turned([(0.0, 0.0), (0.026, 0.004), (0.051, 0.032), (0.058, 0.055)], foot, beam, "BLACK", 20)
    lamp.turned([(0.010, 0.008), (0.010, 0.023), (0.005, 0.028), (0.0, 0.028)], foot, beam, "LIGHT_WHITE", 10)
    return lamp


def _inside_recess(name, points, deep):
    """A lamp that reaches out of its recess fails the build: every point of it lies behind the glass, above the
    floor `deep` metres under the skin, and clear of the walls."""
    back, z, side, long, high, tilt = OVALS[name]
    inner = oval(back, z, side, long - 0.008, high - 0.008, tilt)
    for point in points:
        near, out = surface.onto(point)
        depth = (near - point).dot(out)
        place, around = surface.sheet(near)
        if not (0.006 <= depth <= deep - 0.002 and grid.inside((place, around % 2.0), inner)):
            raise ValueError("%s: the lamp reaches out of its recess, %.2f m behind the nose, %.2f m below the "
                             "windows, %.0f mm under the skin" % (name, place, -near.z, depth * 1000))


def _inspect(name, outline, into):
    """The light that shines on the wing's leading edge and the engine inlet: a round lamp flush with the skin."""
    back, z, side = OVALS[name][:3]
    _hole(name, outline, 0.045, "BARE_METAL", "BLACK", into)
    foot, out = sheets.spot(sheets.at(back, z, side), 0.044)
    lamp = Pieces()
    lamp.turned([(0.041, 0.034), (0.038, 0.034), (0.030, 0.014), (0.012, 0.004), (0.0, 0.004)], foot, out,
                "REFLECTOR", 20)
    lamp.turned([(0.008, 0.004), (0.008, 0.018), (0.0, 0.022)], foot, out, "LIGHT_WHITE", 10)
    lamp.made("BODY_%s_LAMP" % name, into, detail=1)
    # The square plate round it with its screws: photos of the right side of D-CSNC and the left of a C-146.
    corners = openings.rounded([(-0.080, -0.072), (0.080, -0.072), (0.080, 0.072), (-0.080, 0.072)], 0.022, 3)
    frame = sheets.panel(patch(back, z, side, openings.fine(corners, 0.05)), [outline], step=0.05)
    sheets.lay("BODY_%s_PLATE" % name, frame, "PAINT_BODY", into, -0.0012)["detail"] = 1
    screws = Pieces()
    for along, up in ((-0.066, -0.058), (0, -0.062), (0.066, -0.058), (-0.070, 0), (0.070, 0), (-0.066, 0.058),
                      (0, 0.062), (0.066, 0.058)):
        foot, out = sheets.spot(patch(back, z, side, [(along, up)])[0], -0.0012)
        screws.turned([(0.0045, 0.0), (0.0035, 0.0008), (0.0, 0.0008)], foot, out, "STEEL", 6)
    screws.made("BODY_%s_SCREWS" % name, into, detail=2)
    glass = oval(back, z, side, 0.084, 0.084)
    sheets.lay("BODY_%s_GLASS" % name, sheets.panel(glass, step=0.05), "LAMP_GLASS", into, 0.003)


def _emergency(into):
    """A small lamp beside each emergency exit, which lights the way outside: AOM volume 2, PDF page 758. No photo
    shows one for certain, so place and size are estimates."""
    lamps = Pieces()
    for side, front, _, top, _, _ in (openings.DOORS[name] for name in EXITS):
        foot, out = sheets.spot(sheets.at(front - 0.075, top - 0.080, side), -0.0005)
        lamps.turned([(0.024, 0.0), (0.022, 0.004), (0.014, 0.007), (0.0, 0.008)], foot, out, "LIGHT_WHITE", 12)
    lamps.made("BODY_EMERGENCY_LAMPS", into, detail=1)


def build(into, holes):
    """What is in the holes; `holes` are the outlines as they were cut."""
    for name in OVALS:
        if name.startswith("LANDING"):
            _landing(name, holes[name], into)
        elif name.startswith("INSPECT"):
            _inspect(name, holes[name], into)
        else:
            _hole(name, holes[name], 0.090, "PAINT_GREY", "BLACK", into)
    _emergency(into)
    for name in SLOTS:
        _hole(name, holes[name], 0.120, "PAINT_GREY", "BLACK", into)
    for name in INLETS:
        _inlet(name, holes[name], into)


def _inlet(name, outline, into):
    """A NACA inlet: a ramp that goes down between flaring edges to a dark throat."""
    front, _, _, long, wide = INLETS[name]
    deep = wide * 0.45

    def ramp(place):
        return max(0.02, (place[0] - front) / long)
    sheets.rim("BODY_%s_WALL" % name, outline, [(0, 0, 40), (0.001, deep, 90)], "PAINT_WHITE", into, share=ramp)
    floor = sheets.panel(outline, step=0.07)
    dark = [face for face in floor if sum(ramp(place) for place in face) / len(face) > 0.80]
    light = [face for face in floor if face not in dark]
    for part, faces, material in (("RAMP", light, "PAINT_WHITE"), ("THROAT", dark, "BLACK")):
        sheets.lay("BODY_%s_%s" % (name, part), faces, material, into, lambda place: deep * ramp(place) - 0.0005)
