"""The body's tail end: the two strakes under it, the APU's outlet on top of the tail cone, the tail light, the louvres
between the strakes and the red beacon under the belly.

Strakes: photos 005, 009, 080 and 090 and the side view drawing; their angle of 45 degrees is an estimate. The APU is an
option; its outlet is seen on 009, 010, 013 and 080, not on 005, 012 or 019."""
from mathutils import Vector

from blender import paint
from blender.body import grid, openings, ports, sheets, surface
from blender.body.shapes import Pieces, frame

# (metres behind the nose, height of the strake there): drawing, checked against 080
EDGE = ((16.15, 0.012), (16.35, 0.060), (16.60, 0.110), (16.90, 0.165), (17.30, 0.220), (17.70, 0.255), (18.10, 0.280),
        (18.45, 0.300))
OUT, THICK = 0.225, 0.020  # the root's distance from the middle, 090; thickness, estimate


def _strake(side, into):
    letter = "L" if side < 0 else "R"
    way = Vector((side * 0.70, 0.0, -0.714))
    across = Vector((side * 0.714, 0.0, 0.70))
    rings = []
    for i, (back, high) in enumerate(EDGE):
        low, top = 0.62, 1.0
        for _ in range(30):
            half = (low + top) / 2
            low, top = (half, top) if surface.place(back, half).x > OUT else (low, half)
        root = surface.place(back, side * low)
        lean = Vector((0.0, -0.14 * high / 0.30, 0.0)) if i == len(EDGE) - 1 else Vector()
        half = THICK / 2 * min(1.0, 0.25 + i / 3)
        ring = [(-0.03, half), (high * 0.55, half * 0.9), (high - 0.010, half * 0.6), (high, 0.0),
                (high - 0.010, -half * 0.6), (high * 0.55, -half * 0.9), (-0.03, -half)]
        rings.append([root + way * down + across * wide + lean * max(down, 0) / high for down, wide in ring])
    size = len(rings[0])
    faces = [[i * size + k, i * size + k + 1, (i + 1) * size + k + 1, (i + 1) * size + k][::side]
             for i in range(len(rings) - 1) for k in range(size - 1)]
    faces += [list(range(size))[::-side], [(len(rings) - 1) * size + k for k in range(size)][::side]]
    strake = Pieces()
    strake.add([point for ring in rings for point in ring], faces, "PAINT_BODY")
    made = strake.made("BODY_STRAKE_" + letter, into, sharp=30)
    sheet = made.data.uv_layers["UV1"].data  # the livery runs on from the skin, by where the strake really is
    for corner in made.data.loops:
        place = made.data.vertices[corner.vertex_index].co
        sheet[corner.index].uv = paint.body(place, surface.paint_line(-place.y), rear=True)


def _louvres(into):
    """Two rows of ten slots between the strakes (090)."""
    slats = Pieces()
    for side, count in ((-1, 10), (1, 10)):
        for i in range(count):
            back = 16.98 + i * 0.042
            place = Vector((side * 0.085, -back, surface.place(back, 1.0).z))
            foot, out = surface.onto(place)
            axes = frame((0.0, 1.0, 0.0), out)
            slats.box(foot + out * 0.001, (0.125, 0.018, 0.003), "BLACK", axes)
            slats.box(foot + out * 0.006 + Vector((0, 0.011, 0)), (0.130, 0.016, 0.004), "PAINT_WHITE", axes)
    slats.made("BODY_LOUVRES", into, bevel=0.001, detail=1)


def _outlet(into):
    """The APU's outlet: an oval lip on top of the tail's tip with a dark pipe in it."""
    foot, out = surface.onto((0.0, -20.22, surface.place(20.22, 0.0).z))
    pipe = Pieces()
    long = ((0.0, 1.0, 0.0), 2.3)
    pipe.turned([(0.082, -0.030), (0.082, 0.010), (0.079, 0.016), (0.074, 0.016), (0.071, 0.010),
                 (0.068, -0.012)], foot, out, "EXHAUST", 32, stretch=long)
    pipe.turned([(0.070, -0.004), (0.0, -0.004)], foot, out, "BLACK", 32, stretch=long)
    pipe.made("BODY_APU_OUTLET", into)


def _lights(into):
    """The white tail light in the body's tip (005, 080; its glass is made with the skin) and the red anti-collision
    light under the belly. The operating manual's sketch has it at the gear fairing's end; 008, 009 and 015 agree on
    9.71 m, and 082 and 090 show it there too."""
    edge = [surface.place(grid.LAMP, i / 32) for i in range(33)]
    edge += [Vector((-point.x, point.y, point.z)) for point in edge[-2:0:-1]]
    foot = sum(edge, Vector()) / len(edge)
    lamp = Pieces()
    lamp.plate([foot + (point - foot) * 0.97 for point in edge], (0.0, 0.004, 0.0), "REFLECTOR")
    lamp.tube([foot, foot - Vector((0, 0.030, 0)), foot - Vector((0, 0.038, 0))], [0.011, 0.011, 0.005], "LIGHT_WHITE",
              10)
    lamp.made("BODY_TAIL_LAMP", into)
    ring = Pieces()
    size = len(edge)
    rounds = [i / 32 for i in range(33)] + [-i / 32 for i in range(31, 0, -1)]
    rings = [[surface.place(back, v) + surface.facing(back, v) * lift for v in rounds]
             for back, lift in ((20.886, -0.001), (20.889, 0.0016), (20.903, 0.0016), (20.905, -0.001))]
    ring.add([point for line in rings for point in line],
             [[i * size + k, (i + 1) * size + k, (i + 1) * size + (k + 1) % size, i * size + (k + 1) % size]
              for i in range(3) for k in range(size)], "BARE_METAL")
    ring.made("BODY_TAIL_LAMP_RING", into, detail=1)
    foot, out = surface.onto((0.0, -9.71, surface.place(9.71, 1.0).z))
    base = Pieces()
    base.turned([(0.078, -0.004), (0.078, 0.008), (0.066, 0.016), (0.0, 0.016)], foot, out, "BARE_METAL", 28)
    base.turned([(0.018, 0.016), (0.018, 0.060), (0.0, 0.066)], foot, out, "LIGHT_RED", 12)
    base.made("BODY_BEACON_LOWER", into)
    dome = Pieces()
    dome.turned([(0.062, 0.016), (0.061, 0.050), (0.052, 0.078), (0.032, 0.096), (0.0, 0.102)], foot, out,
                "LAMP_GLASS_RED", 28)
    dome.made("BODY_BEACON_LOWER_GLASS", into)


def _plates(into):
    """The oval access covers under the belly (090): two on the rear of the gear fairing."""
    for number, back in enumerate((11.55, 12.35), 1):
        ends = [(-0.19, -0.075), (0.19, -0.075), (0.19, 0.075), (-0.19, 0.075)]
        outline = openings.fine(openings.rounded(ends, 0.07, 5), 0.09)
        flat = ports.patch(back, surface.place(back, 0.94).z, 1, outline)
        sheets.raised("BODY_BELLY_COVER_%d" % number, flat, 0.0035, "PAINT_WHITE", into)


def build(into):
    for side in (-1, 1):
        _strake(side, into)
    for part in (_louvres, _outlet, _lights, _plates):
        part(into)
