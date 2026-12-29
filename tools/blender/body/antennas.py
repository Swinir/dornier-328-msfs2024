"""Antennas, drains and the pipes by the wing root. Places from the solved photos 001, 005, 009, 010, 013, 015, 019
and from 080, 082 and 090 by eye. What each is for comes from the antenna page (02-01-00, page 6) of the 328-100
operating manual, volume 2, whose places agree within 0.4 m; it shows more, which are optional."""
from mathutils import Vector

from blender.body import surface
from blender.body.shapes import Pieces, frame

AHEAD = Vector((0.0, 1.0, 0.0))
# (metres behind the nose, to the right, chords at foot and tip, height, tip further back, thickness, material)
ROOF = ((5.16, 0.0, (0.16, 0.09), 0.105, 0.045, 0.016, "BLACK"),  # transponders
        (5.92, 0.0, (0.16, 0.09), 0.105, 0.045, 0.016, "BLACK"),
        (4.17, -0.02, (0.11, 0.07), 0.055, 0.02, 0.020, "PAINT_WHITE"))
BELLY = ((6.02, 0.0, (0.20, 0.12), 0.250, 0.110, 0.022, "PAINT_WHITE"),  # 080, 090: radio 2
         (4.95, 0.0, (0.13, 0.08), 0.090, 0.040, 0.014, "BLACK"),         # 080, 090: distance 1
         (8.35, 0.0, (0.12, 0.08), 0.085, 0.035, 0.014, "BLACK"))         # 090: distance 2


def _low(pieces, back, right, long, wide, high, up, material):
    """A low streamlined housing, like a flattened drop."""
    foot, out = surface.onto(_near(back, right, up))
    ahead = (AHEAD - out * AHEAD.dot(out)).normalized()
    shares = ((0.5, 0.05), (0.46, 0.45), (0.34, 0.82), (0.15, 1.0), (-0.10, 0.92), (-0.32, 0.55), (-0.46, 0.18),
              (-0.5, 0.04))
    path = [foot + ahead * long * along for along, _ in shares]
    path = [surface.onto(point)[0] for point in path]
    pieces.tube(path, [wide / 2 * share for _, share in shares], material, 12, flat=2 * high / wide, up=out)


def _near(back, right, up):
    """A point of the roof or the belly at a distance from the middle plane."""
    low, high = (0.0, 0.5) if up else (1.0, 0.5)
    for _ in range(30):
        half = (low + high) / 2
        low, high = (half, high) if surface.place(back, half).x < abs(right) else (low, half)
    point = surface.place(back, low)
    return Vector((right, point.y, point.z))


def _rods(into):
    """The emergency transmitter's thin rod beside the dorsal fin on a small swept foot; both ends agree with 005 and
    013 to 2 px. It is on the left only: three aircraft show none on the right (G-BZOG, N329MX, N330MX)."""
    foot, out = surface.onto((-0.480, -15.780, 0.755))
    tip = Vector((-0.620, -16.040, 1.035))
    way = (tip - foot).normalized()
    rod = Pieces()
    rod.fin(foot + AHEAD * 0.020, out, AHEAD, (0.110, 0.030), 0.055, 0.050, 0.030, "PAINT_WHITE")
    rod.tube([foot + way * 0.02, foot + way * 0.10, tip - way * 0.012, tip], [0.009, 0.0065, 0.0035, 0.002],
             "PAINT_WHITE", 8)
    rod.made("BODY_ROD_ANTENNA_L", into, detail=1)


def _tee(into):
    """The T on the top behind the wing: a post with a flat plate (005, 013, 015, 019)."""
    foot, out = surface.onto(_near(10.20, 0.0, True))
    tee = Pieces()
    tee.fin(foot, out, AHEAD, (0.20, 0.12), 0.170, 0.02, 0.030, "PAINT_WHITE")
    middle = foot + out * 0.175 - AHEAD * 0.02
    outline = [(0.17, 0.0), (0.12, 0.05), (-0.10, 0.06), (-0.17, 0.03), (-0.17, -0.03), (-0.10, -0.06), (0.12, -0.05)]
    tee.plate([middle + AHEAD * along + Vector((across, 0, 0)) for along, across in outline], out * 0.018,
              "PAINT_WHITE")
    tee.made("BODY_TEE_ANTENNA", into, bevel=0.003, detail=1)


def _pipes(into):
    """A pipe with its open end ahead on each side under the wing's leading edge (001, 006, 009, 015)."""
    for side, letter in ((-1, "L"), (1, "R")):
        foot, out = surface.onto((side * 0.925, -7.98, 0.800))
        pipe = Pieces()
        start = foot + out * 0.022
        pipe.turned([(0.0, -0.36), (0.040, -0.33), (0.066, -0.20), (0.068, 0.10), (0.066, 0.106), (0.061, 0.106),
                     (0.059, 0.09), (0.057, -0.10), (0.0, -0.10)], start, (side * -0.10, 1.0, 0.02), "PAINT_WHITE", 28)
        pipe.turned([(0.0575, -0.02), (0.0, -0.02)], start, (side * -0.10, 1.0, 0.02), "BLACK", 28)
        pipe.made("BODY_ROOT_PIPE_" + letter, into)


def build(into):
    for number, (back, right, chords, height, sweep, thick, material) in enumerate(ROOF + BELLY, 1):
        roof = number <= len(ROOF)
        foot, out = surface.onto(_near(back, right, roof))
        blade = Pieces()
        blade.fin(foot, out, AHEAD, chords, height, sweep, thick, material)
        blade.made("BODY_BLADE_ANTENNA_%d" % number, into, detail=1, sharp=50)
    for side in (-1, 1):  # a small swept blade low on each side of the nose (all solved photos)
        foot, out = surface.onto((side * 0.56, -2.50, -1.33))
        blade = Pieces()
        blade.fin(foot, out, AHEAD, (0.150, 0.110), 0.085, 0.060, 0.020, "PAINT_WHITE")
        blade.made("BODY_NOSE_BLADE_" + ("L" if side < 0 else "R"), into, detail=1, sharp=50)
    low = Pieces()
    _low(low, 3.76, 0.0, 0.34, 0.14, 0.035, True, "PAINT_WHITE")
    _low(low, 6.89, -0.24, 0.13, 0.09, 0.022, True, "PAINT_WHITE")
    _low(low, 3.10, 0.0, 0.42, 0.10, 0.040, False, "PAINT_WHITE")  # marker beacon
    _low(low, 5.55, 0.20, 0.42, 0.22, 0.045, False, "PAINT_WHITE")  # direction finder: 082, 090 and the manual
    for back in (12.67, 13.46):  # radio altimeters: places from the manual, the size of the flat plates is a guess
        foot, out = surface.onto(_near(back, -0.29, False))
        axes = frame(AHEAD, out)
        low.box(foot + out * 0.003, (0.110, 0.110, 0.010), "PAINT_WHITE", axes)
        for along, across in ((-0.044, -0.044), (-0.044, 0.044), (0.044, -0.044), (0.044, 0.044)):
            head = foot + out * 0.008 + axes.col[1] * along + axes.col[0] * across
            low.turned([(0.005, 0.0), (0.005, 0.0012), (0.0, 0.0012)], head, out, "STEEL", 6)
    low.made("BODY_LOW_ANTENNAS", into, detail=1)
    drains = Pieces()
    for back, right in ((7.96, -0.24), (18.30, -0.10), (18.63, -0.12)):  # 005; 010
        foot, out = surface.onto(_near(back, right, False))
        drains.tube([foot - out * 0.01, foot + out * 0.045, foot + out * 0.075 - AHEAD * 0.03], [0.010, 0.010, 0.008],
                    "STEEL", 10)
    drains.made("BODY_DRAINS", into, detail=1)
    _rods(into)
    _tee(into)
    _pipes(into)
