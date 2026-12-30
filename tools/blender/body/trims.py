"""What is fixed round the doors: rain gutters over the baggage and the service door, bare metal plates under the doors
against scratches; and the lightning strips on the radome."""
from blender.body import grid, sheets, surface
from blender.body.shapes import Pieces

GUTTERS = ((-1, ((13.620, 0.630), (14.300, 0.605), (14.970, 0.570))),  # 005, 008, 010, 020
           (1, ((12.250, 0.440), (12.670, 0.438), (13.090, 0.430))))   # 019
# Side, and corners as (metres behind the nose, height)
PLATES = {"ENTRANCE": (-1, ((3.620, -1.062), (4.400, -1.062), (4.400, -1.155), (3.640, -1.150))),  # 005, 010, 013, 015
          "CARGO": (-1, ((13.840, -1.005), (14.840, -1.005), (14.860, -1.085), (13.880, -1.090))),  # 005, 013, 008, 020
          "SERVICE": (1, ((12.230, -1.097), (12.920, -1.097), (12.960, -1.165), (12.300, -1.160)))}  # 001, 006, 009
# Lightning strips on the radome, from near its tip to its joint: x, y, z on the right; 005-015, 001, 006, 009
STRIPS = (((0.070, -0.080, -0.790), (0.290, -0.540, -0.435)), ((0.140, -0.065, -0.930), (0.490, -0.570, -0.870)),
          ((0.060, -0.080, -1.060), (0.120, -0.560, -1.220)))


def build(into):
    gutters = Pieces()
    for side, knots in GUTTERS:
        path = []
        for back in grid.steps([(knots[0][0], 0.10), (knots[-1][0], None)]):
            foot, out = sheets.spot(sheets.at(back, surface.between(knots, back), side))
            path.append(foot + out * 0.004)
        gutters.tube(path, [0.003] + [0.0075] * (len(path) - 2) + [0.003], "PAINT_WHITE", 8, up=(0, 0, 1))
    gutters.made("BODY_GUTTERS", into, detail=1)
    for name, (side, places) in PLATES.items():
        sheets.raised("BODY_SCUFF_" + name, sheets.corners(places, side, 0.012), 0.0012, "BARE_METAL", into)
    strips = Pieces()
    for side in (-1, 1):
        for one, other in STRIPS:
            path = []
            for i in range(13):
                spot = [a + (b - a) * i / 12 for a, b in zip(one, other)]
                foot, out = surface.onto((spot[0] * side, spot[1], spot[2]))
                path.append(foot + out * 0.0004)
            strips.tube(path, 0.004, "BARE_METAL", 6, flat=0.35, up=surface.onto(path[6])[1])
    strips.made("BODY_LIGHTNING_STRIPS", into, detail=1)
