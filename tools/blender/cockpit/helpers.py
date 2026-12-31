"""Three coarse closed meshes nobody sees: one the mouse meets on the panels, one the camera meets at the panes, and
a shell outside the lining that keeps daylight out."""
import numpy as np
from mathutils import Vector

from blender.cockpit import wall
from blender.cockpit.floor import CROSS_BOX
from blender.cockpit.lining import PANES, fill, flat, outline
from blender.cockpit.places import CEILING_DOOR, DOORWAY, FLOOR, SIDES
from blender.cockpit.shapes import Solid, place

BEHIND = 0.005          # how far the hull stays behind the faces
OUTSIDE = 0.016         # how far the shell stays outside the lining
# The panels part's layout, right halves. Glareshield: (x, four corners (y, z) from the lower rear edge round the top)
PANEL = ((0.895, -1.832, -0.251), (0.803, -1.795, -0.145), (0.711, -1.772, -0.078), (0.560, -1.735, 0.028))
GLARESHIELD = ((0.000, (-1.976, 0.117), (-2.018, 0.236), (-1.450, 0.096), (-1.740, 0.036)),
               (0.247, (-1.972, 0.117), (-2.002, 0.233), (-1.600, 0.096), (-1.740, 0.036)),
               (0.640, (-1.952, 0.111), (-2.185, 0.170), (-1.920, 0.096), (-1.900, 0.086)),
               (0.715, (-2.060, 0.120), (-2.215, 0.158), (-2.030, 0.096), (-2.025, 0.092)))
PEDESTAL = ((-1.885, 0.222, -0.262), (-2.080, 0.210, -0.395), (-2.100, 0.205, -0.342), (-2.185, 0.170, -0.330),
            (-2.300, 0.160, -0.355), (-2.395, 0.152, -0.407), (-2.685, 0.152, -0.407))   # y, half width, top
OVERHEAD = ((0.172, -2.003, 0.456), (0.328, -2.135, 0.502), (0.328, -2.463, 0.615))
BREAKERS = ((0.328, -2.463, 0.615), (0.328, -2.665, 0.651))


def helper(solid, name, into):
    """Its object, marked as unseen."""
    solid.thing(name, into, sharp=180)["helper"] = 1


def slab(solid, half, toward, thick):
    """A mirrored flat outline made into a closed plate, `BEHIND` its face. `toward` points away from the viewer."""
    ring = [Vector(point) for point in half] + [Vector((-x, y, z)) for x, y, z in half[::-1]]
    out = (ring[1] - ring[0]).cross(ring[-1] - ring[0]).normalized()
    out = out if out.dot(Vector(toward)) > 0 else -out
    front, rear = [p + out * BEHIND for p in ring], [p + out * thick for p in ring]
    turned = (front[1] - front[0]).cross(front[-1] - front[0]).dot(out) > 0
    solid.loft([front, rear] if turned else [rear, front], "BLACK")


def panels(into):
    """Main panel, glareshield, pedestal, overhead and the breaker panels at the sides and the rear in one object."""
    solid = Solid()
    slab(solid, PANEL, (0, 1, 0), 0.090)
    slab(solid, OVERHEAD, (0, 0, 1), 0.025)
    slab(solid, BREAKERS, (0, 0, 1), 0.040)
    sections = [(-x, *line) for x, *line in GLARESHIELD[:0:-1]] + list(GLARESHIELD)
    solid.loft([[(x, y, z) for y, z in line] for x, *line in sections], "BLACK")
    solid.loft([[(-half, y, FLOOR), (-half, y, top), (half, y, top), (half, y, FLOOR)] for y, half, top in PEDESTAL],
               "BLACK")
    for side in SIDES:
        solid.box((0.028, 0.380, 0.420), "BLACK", place((side * 1.049, -2.750, -0.300), y=2 * side), 0)
    solid.box((0.216, 0.012, 0.352), "BLACK", place((0.475, -3.034, 0.145)), 0)
    helper(solid, "PANEL_COLLISION", into)


def layers(solid, spots, faces, border, low, high):
    """Two copies of a net at the depths low(back, around) and high(...), closed along its borders."""
    count, points = len(spots), []
    for deep in (low, high):
        points += [wall.point(back, away / wall.ROUND_METRES, deep(back, away / wall.ROUND_METRES))
                   for back, away in spots]
    a, b, c = (points[count + i] for i in faces[0][:3])
    inside = wall.inward(spots[faces[0][0]][0], spots[faces[0][0]][1] / wall.ROUND_METRES)
    net = [tuple(int(i) for i in face) for face in faces]
    if (b - a).cross(c - a).dot(inside) < 0:
        net = [face[::-1] for face in net]
    edges = {(face[i], face[(i + 1) % len(face)]) for face in net for i in range(len(face))}
    made = [face[::-1] for face in net] + [tuple(i + count for i in face) for face in net]
    made += [(i, j, j + count, i + count) for i, j in edges if (j, i) not in edges]
    solid.add(points, made, border)


def windscreen(into):
    """One thin sheet over all four panes and the posts between them."""
    lines = [np.array(outline(name, side, 0.01)) for name, side in PANES]
    every = np.concatenate(lines)
    grid, across = [], np.linspace(every[:, 1].min() * 0.985, every[:, 1].max() * 0.985, 21)
    for around in across:
        backs = []
        for line in lines:
            for (b0, a0), (b1, a1) in zip(line, np.roll(line, -1, 0)):
                if min(a0, a1) <= around <= max(a0, a1):
                    backs.append(b0 if a0 == a1 else b0 + (b1 - b0) * (around - a0) / (a1 - a0))
        grid.append((min(backs), max(backs)) if backs else None)
    known = [i for i, one in enumerate(grid) if one]
    ends = [np.interp(range(21), known, [grid[i][j] for i in known]) for j in (0, 1)]
    spots = [(low + (high - low) * i / 4, around * wall.ROUND_METRES)
             for low, high, around in zip(*ends, across) for i in range(5)]
    faces = [(5 * j + i, 5 * j + i + 1, 5 * j + i + 6, 5 * j + i + 5) for j in range(20) for i in range(4)]
    solid = Solid()
    layers(solid, spots, faces, "BLACK", lambda back, around: 0.028, lambda back, around: 0.034)
    helper(solid, "WINDSHIELD_COLLISION", into)


def occluder(into):
    """The shell: round the lining, under the floor, before the feet wall and behind the racks."""
    solid = Solid()
    backs = np.linspace(wall.FRONT - 0.010, wall.REAR + 0.040, 8)
    low = FLOOR - 0.010
    right = [flat((back, wall.at_height(back, low, 1))) for back in backs]
    ring = [(x, -y) for x, y in right]
    ring += [tuple(p) for p in np.linspace(ring[-1], right[-1], 16)[1:-1]] + right[::-1]
    ring += [tuple(p) for p in np.linspace(right[0], (right[0][0], -right[0][1]), 12)[1:-1]]
    holes = []
    for name, side in PANES:
        line = [flat(spot) for spot in outline(name, side, 0.026)]
        holes.append(line[::max(1, len(line) // 16)])
    spots, faces = fill(ring, holes, [], 0.34)
    layers(solid, spots, faces, "BLACK", lambda back, around: wall.depth(back, around) - OUTSIDE - 0.008,
           lambda back, around: wall.depth(back, around) - OUTSIDE)
    wide = [abs(wall.point(back, y / wall.ROUND_METRES).x) + OUTSIDE for back, (_, y) in zip(backs, right)]
    # its floor and its front end keep out of the nose gear's well
    y0, y1, half = -1.205, -2.090, CROSS_BOX[0] + 0.004
    right = [(half, y1), (half, y0)] + [(float(np.interp(-y, backs, wide)), y) for y in np.linspace(y0, y1, 5)]
    rear = [(one, -back) for back, one in zip(backs, wide) if -back < y1 - 0.02]
    rear = [(float(np.interp(-y1, backs, wide)), y1)] + rear
    for ring in (right, [(-x, y) for x, y in right[::-1]], rear + [(-x, y) for x, y in rear[::-1]]):
        solid.loft([[(x, y, z) for x, y in ring] for z in (low, low - 0.002)], "BLACK")
    ends(solid, wall.FRONT - 0.004, -0.715)
    ends(solid, wall.REAR + 0.034, low)
    helper(solid, "COCKPIT_OCCLUDER", into)


def ends(solid, back, low):
    """The plate across the shell at one end; the rear one leaves the doorway open."""
    y, rear = -back, back > 2
    rows = [(abs(wall.point(back, a).x) + OUTSIDE, max(low, wall.point(back, a).z - 0.010))
            for a in np.linspace(0.03, wall.at_height(back, low, 1), 9)]
    if not rear:
        ring = [(x, z) for x, z in rows] + [(-x, z) for x, z in rows[::-1]]
        solid.loft([[(x, y + 0.006, z) for x, z in ring], [(x, y, z) for x, z in ring]], "BLACK")
        return
    x, head = DOORWAY + 0.045, CEILING_DOOR + 0.055
    for side in SIDES:
        ring = [(x, low), (x, float(np.interp(x, *zip(*rows))))] + [(a, z) for a, z in rows if a > x]
        ring = [(side * a, z) for a, z in ring]
        loops = [[(a, y + shift, z) for a, z in ring] for shift in (0.006, 0.0)]
        solid.loft(loops if side > 0 else loops[::-1], "BLACK")
    arch = [(a, z) for a, z in rows if a < x] + [(x, float(np.interp(x, *zip(*rows)))), (x, head)]
    ring = [(-a, z) for a, z in arch[::-1]] + arch
    solid.loft([[(a, y + shift, z) for a, z in ring] for shift in (0.006, 0.0)], "BLACK")


def build(into):
    """All three."""
    panels(into)
    windscreen(into)
    occluder(into)
