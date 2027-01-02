"""Air data probes and small fittings on the nose and the sides. Places measured through the solved cameras of photos
001, 005, 006, 008, 009, 010, 013, 015, 019 and 020; shapes from 005, 009, 010, 015 and the AAIB's picture of G-BWIR."""
import math

from mathutils import Vector

from blender.body import openings, ports, sheets, surface
from blender.body.shapes import Pieces, frame

AHEAD = Vector((0.0, 1.0, 0.0))
VANES = (1.055, -1.93, -0.26)                              # angle of attack, both sides
PITOTS = ((-1.085, -1.865, -0.525), (-0.935, -1.665, -0.905), (0.950, -1.680, -0.880))  # two left, one right
TEMPERATURE = (-0.430, -1.200, -0.060)                      # a black T, left only (005, 010, 042, 043)
STATICS = ((2.980, -1.050), (4.600, -1.240))               # both sides: three aircraft left, one right
POWER = (2.525, -0.825)                                    # the lid of the external power socket, left only: 005
PORTS = ((-1, 4.65, -0.530), (-1, 10.945, -0.480), (1, 12.025, -0.555))  # round flush sockets
VENTS = ((9.61, -0.995), (9.63, -1.075), (9.75, -1.015), (9.99, -1.065), (10.01, -1.145))  # 005, on the left fairing
DOTS = ((3.07, -0.32), (11.33, -0.41), (11.40, -0.41), (11.34, -0.545), (11.41, -0.545))  # tiny dark heads, both sides


def _vane(side, into):
    """The angle of attack vane: a round plate with a small wedge that swings in the wind."""
    foot, out = surface.onto((side * VANES[0], *VANES[1:]))
    ahead = (AHEAD - out * AHEAD.dot(out)).normalized()
    vane = Pieces()
    vane.turned([(0.043, 0.0), (0.043, 0.0025), (0.040, 0.004), (0.016, 0.004), (0.014, 0.010), (0.0, 0.010)], foot,
                out, "BARE_METAL", 28)
    hub = foot + out * 0.010
    vane.tube([hub + ahead * 0.012, hub - ahead * 0.030, hub - ahead * 0.095], [0.009, 0.006, 0.002], "BLACK", 6,
              flat=2.4, up=out)
    vane.made("BODY_VANE_" + ("L" if side < 0 else "R"), into, detail=1)


def _pitot(number, place, into):
    """A pitot head: a plate, a swept mast and a tube that points ahead, open at the front."""
    foot, out = surface.onto(place)
    ahead = (AHEAD - out * AHEAD.dot(out)).normalized()
    head = Pieces()
    outline = [(0.055 * math.cos(a), 0.024 * math.sin(a)) for a in (math.tau * k / 16 for k in range(16))]
    axes = frame(ahead, out)
    head.plate([foot + ahead * x + axes.col[0] * y - out * 0.001 for x, y in outline], out * 0.004, "BARE_METAL")
    head.fin(foot + out * 0.002, out, ahead, (0.070, 0.045), 0.070, -0.035, 0.013, "BARE_METAL")
    middle = foot + out * 0.070 + ahead * 0.035
    head.turned([(0.0, -0.045), (0.006, -0.040), (0.0105, -0.015), (0.0105, 0.070), (0.007, 0.115), (0.0045, 0.115),
                 (0.0045, 0.095), (0.0, 0.095)], middle, ahead, "STEEL", 12)
    head.made("BODY_PITOT_%d" % number, into, detail=1)


def _temperature(into):
    foot, out = surface.onto(TEMPERATURE)
    ahead = (AHEAD - out * AHEAD.dot(out)).normalized()
    probe = Pieces()
    probe.turned([(0.030, 0.0), (0.030, 0.003), (0.014, 0.005), (0.0, 0.005)], foot, out, "BLACK", 20)
    probe.fin(foot, out, ahead, (0.036, 0.030), 0.062, -0.006, 0.016, "BLACK")
    probe.turned([(0.0, -0.045), (0.009, -0.042), (0.012, -0.010), (0.012, 0.045), (0.009, 0.050), (0.009, 0.030),
                  (0.0, 0.030)], foot + out * 0.066 + ahead * 0.006, ahead, "BLACK", 12)
    probe.made("BODY_TEMPERATURE_PROBE", into, detail=1)


def _statics(side, into):
    """Two static plates on each side, each with two dark holes and two tiny dots ahead of them (005, 013, 015 and the
    right side of D-CSNC). The plates' own edges are not seen: their size is a guess."""
    letter = "L" if side < 0 else "R"
    corners = [(-0.058, -0.030), (0.058, -0.030), (0.058, 0.030), (-0.058, 0.030)]
    outline = openings.fine(openings.rounded(corners, 0.012, 3), 0.08)
    for number, (back, z) in enumerate(STATICS, 1):
        name = "%d_%s" % (number, letter)
        sheets.raised("BODY_STATIC_PLATE_" + name, ports.patch(back, z, side, outline), 0.0004, "PAINT_BODY", into)
        holes = Pieces()
        for along, up, wide, lift in ((-0.040, 0.0, 0.0075, 0.0004), (0.040, 0.0, 0.0075, 0.0004),
                                      (-0.075, 0.009, 0.004, 0.0), (-0.081, -0.012, 0.004, 0.0)):
            foot, out = sheets.spot(ports.patch(back, z, side, [(along, up)])[0], -lift)
            holes.turned([(wide, 0.0), (wide * 0.8, 0.0005), (0.0, 0.0003)], foot, out, "BLACK", 8)
        holes.made("BODY_STATIC_HOLES_" + name, into, detail=2)


def _power(into):
    """What holds the closed lid of the external power socket: four round fasteners and two hinges (005, C-146A). Its
    joint is in seams.PANELS, its text in marks."""
    back, z = POWER
    fittings = Pieces()
    for along, up in ((-0.066, 0.007), (-0.069, -0.024), (0.068, 0.007), (0.064, -0.021)):
        foot, out = sheets.spot(ports.patch(back, z, -1, [(along, up)])[0])
        fittings.turned([(0.012, -0.001), (0.012, 0.0012), (0.0105, 0.0016), (0.0, 0.0014)], foot, out, "STEEL", 14)
    for along in (-0.077, 0.057):
        foot, out = sheets.spot(ports.patch(back, z, -1, [(along, -0.058)])[0])
        fittings.box(foot, (0.012, 0.050, 0.006), "PAINT_WHITE", frame(AHEAD, out))
    fittings.made("BODY_POWER_LID_FITTINGS", into, detail=1)


def _small(into):
    """Sockets, outlets and tiny heads that are only turned parts pressed on the skin."""
    parts, tiny = Pieces(), Pieces()
    for side, back, z in PORTS:
        foot, out = surface.onto(surface.place(*surface.at_height(back, z, side)))
        parts.turned([(0.032, -0.002), (0.032, 0.0015), (0.030, 0.003), (0.020, 0.003), (0.019, 0.001), (0.0, 0.001)],
                     foot, out, "BARE_METAL", 24)
        parts.turned([(0.012, 0.0012), (0.011, 0.0035), (0.0, 0.004)], foot, out, "STEEL", 12)
        for turn in range(8):  # eight screws round it: 6675060
            angle = turn * math.pi / 4
            foot, out = sheets.spot(ports.patch(back, z, side, [(0.046 * math.cos(angle), 0.046 * math.sin(angle))])[0])
            tiny.turned([(0.004, -0.001), (0.0035, 0.0008), (0.0, 0.0010)], foot, out, "STEEL", 6)
    for back, z in VENTS:
        foot, out = surface.onto(surface.place(*surface.at_height(back, z, -1)))
        parts.turned([(0.023, -0.003), (0.023, 0.003), (0.020, 0.004), (0.018, 0.003), (0.018, 0.0012), (0.0, 0.0012)],
                     foot, out, "BLACK", 16)
    foot, out = surface.onto((1.07, -3.235, -0.89))  # a black oval on the right side (001, 006, 009, 019)
    parts.turned([(0.022, -0.003), (0.022, 0.002), (0.018, 0.003), (0.0, 0.0015)], foot, out, "BLACK", 16,
                 stretch=((0, 1, 0), 1.5))
    foot, out = surface.onto((0.585, -0.960, -1.055))  # the ice detector: red in 001, 006 and 009, named by the manual
    parts.turned([(0.028, -0.003), (0.028, 0.002), (0.0, 0.002)], foot, out, "PAINT_WHITE", 16)
    parts.fin(foot, out, AHEAD, (0.052, 0.036), 0.046, 0.004, 0.018, "RED")
    parts.tube([foot + out * 0.044, foot + out * 0.070], 0.0032, "STEEL", 8)
    for side in (-1, 1):
        for back, z in DOTS:
            foot, out = surface.onto(surface.place(*surface.at_height(back - (0.045 if side > 0 and back > 9 else 0), z,
                                                                      side)))
            tiny.turned([(0.0075, -0.001), (0.0065, 0.0012), (0.0, 0.0018)], foot, out, "BLACK", 10)
    parts.made("BODY_SOCKETS", into, detail=1)
    tiny.made("BODY_DOTS", into, detail=2)


def build(into):
    for side in (-1, 1):
        _vane(side, into)
        _statics(side, into)
    for number, place in enumerate(PITOTS, 1):
        _pitot(number, place, into)
    _temperature(into)
    _power(into)
    _small(into)
