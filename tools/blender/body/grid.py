"""The body's mesh laid flat: a net of quads with holes for the openings, and triangles that join the net to them.

Flat places are (back, v): metres behind the nose, and once round the body from the top (0) over the right side to the
belly (1) and up the left side (2). The net's quads stay regular away from the openings, and the direction every
corner faces is taken from the exact shape, so the triangles do not show in reflections.
"""
import math

from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

from blender import paint
from blender.body import surface

ROUND_METRES = 3.6  # half the way round the cabin: makes the flat net true to scale
LAMP = 20.90        # the tail light's glass is the tip of the body from here on
BESIDE = (0.004, 0.010, 0.018, 0.029)  # narrow rows on each side of a fairing's edge: 15 to 105 mm away


def steps(marks):
    """Numbers from the first mark to the last: `marks` is [(from, step), ..., (end, None)]."""
    made = []
    for (start, step), (end, _) in zip(marks, marks[1:]):
        parts = max(1, round((end - start) / step))
        made += [start + (end - start) * part / parts for part in range(parts)]
    return made + [marks[-1][0]]


def columns():
    """Distances behind the nose of the net's rings: close together where the body's line bends."""
    nose = [0.0, 0.006, 0.02, 0.045, 0.08, 0.125, 0.18, 0.25, 0.33, 0.42, 0.50]
    middle = steps([(0.58, 0.075), (3.35, 0.15), (6.05, 0.08), (6.45, 0.15), (6.90, 0.11), (paint.HALF, 0.16),
                    (11.60, 0.08), (12.20, 0.16), (18.5, 0.15), (20.4, None)])
    return nose + middle + [20.6, 20.75, 20.85, LAMP, 20.93, 20.955, surface.LENGTH]


def rows():
    """The net's lines along the body, once round. Two of them on each side run along the edges of the fairings,
    with narrow rows beside them for the fillet and where the fairings' shoulders are round."""
    half, start = [], 0.0
    for edge, bend in ((surface.UPPER, 0.158), (surface.LOWER, None)):
        half += steps([(start, 0.026)] + [(bend, 0.009)] * bool(bend) + [(edge - BESIDE[-1], None)])
        half += [edge - far for far in reversed(BESIDE[:-1])] + [edge] + [edge + far for far in BESIDE[:-1]]
        start = edge + BESIDE[-1]
    half += steps([(start, 0.009), (0.790, 0.020), (1.0, None)])
    return half + [2.0 - v for v in reversed(half[1:-1])] + [2.0]


def flat(outline):
    """An outline of openings.py on the flat net, with points where the livery sheet is cut."""
    places = [(back, around % 2.0) for back, around in outline]
    made = []
    for one, other in zip(places, places[1:] + places[:1]):
        made.append(one)
        if (one[0] - paint.HALF) * (other[0] - paint.HALF) < 0:
            share = (paint.HALF - one[0]) / (other[0] - one[0])
            made.append((paint.HALF, one[1] + share * (other[1] - one[1])))
    return made


def inside(place, outline):
    """Whether a flat place lies within an outline."""
    x, y = place
    within = False
    for (x1, y1), (x2, y2) in zip(outline, outline[1:] + outline[:1]):
        if (y1 > y) != (y2 > y) and x < x1 + (y - y1) / (y2 - y1) * (x2 - x1):
            within = not within
    return within


def near(place, outline, reach):
    """Whether a flat place is closer to the outline's points than `reach` metres."""
    return any(math.hypot(place[0] - x, (place[1] - y) * ROUND_METRES) < reach for x, y in outline)


def net(across, around, holes, margin=0.4):
    """Faces (lists of flat places) of the net with the holes cut out. `margin` is how much of a cell stays free
    between an outline and the first whole quad."""
    cells = [(i, j) for i in range(len(across) - 1) for j in range(len(around) - 1)]
    taken = set()
    boxes = [(hole, *(pick(place[k] for place in hole) for k in (0, 1) for pick in (min, max))) for hole in holes]
    dense = {id(hole): _dense(hole) for hole in holes}
    for i, j in cells:
        low, high, one, other = across[i], across[i + 1], around[j], around[j + 1]
        wide, tall = (high - low) * margin, max((other - one) * margin, 0.006)
        centre = ((low + high) / 2, (one + other) / 2)
        for hole, first, last, under, over in boxes:
            if high + wide < first or low - wide > last or other + tall < under or one - tall > over:
                continue
            if any(low - wide < x < high + wide and one - tall < y < other + tall for x, y in dense[id(hole)]) \
                    or inside(centre, hole):
                taken.add((i, j))
                break
    faces = [[(across[i], around[j]), (across[i + 1], around[j]), (across[i + 1], around[j + 1]),
              (across[i], around[j + 1])] for i, j in cells if (i, j) not in taken]
    while taken:
        group = _connected(taken)
        taken -= group
        faces += _filled(across, around, group, holes)
    return faces


def _dense(outline):
    """The outline with points so close together that none of the net's narrow rows slips through between two."""
    made = []
    for (x, y), (to_x, to_y) in zip(outline, outline[1:] + outline[:1]):
        parts = max(1, math.ceil(abs(to_y - y) / 0.004))
        made += [(x + (to_x - x) * part / parts, y + (to_y - y) * part / parts) for part in range(parts)]
    return made


def _connected(cells):
    """One group of cells that share sides."""
    start = min(cells)
    group, open_ends = {start}, [start]
    while open_ends:
        i, j = open_ends.pop()
        for cell in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
            if cell in cells and cell not in group:
                group.add(cell)
                open_ends.append(cell)
    return group


def _filled(across, around, group, holes):
    """Triangles between the edge of a group of cells and the holes in it. The fairings' edges and the cut of the
    livery stay edges of the mesh."""
    kept = (surface.UPPER, surface.LOWER, 2 - surface.UPPER, 2 - surface.LOWER)
    boxes = {(i, j): (across[i], across[i + 1], around[j], around[j + 1]) for i, j in group}
    centres = [((a + b) / 2, (c + d) / 2) for a, b, c, d in boxes.values()]
    own = [hole for hole in holes if any(inside(centre, hole) or near(centre, hole, 0.3) for centre in centres)]
    edges = []
    for (i, j), (low, high, one, other) in boxes.items():
        for beside, line in (((i - 1, j), ((low, one), (low, other))), ((i + 1, j), ((high, one), (high, other))),
                             ((i, j - 1), ((low, one), (high, one))), ((i, j + 1), ((low, other), (high, other)))):
            along_cut = line[0][0] == line[1][0] == paint.HALF
            along_joint = line[0][1] == line[1][1] and line[0][1] in kept
            inner = any(inside(end, hole) for end in line for hole in own)
            if beside not in group or ((along_cut or along_joint) and not inner):
                edges.append(line)
    corners = sorted({(x, y) for a, b, c, d in boxes.values() for x in (a, b) for y in (c, d)})
    free = [corner for corner in corners if not any(inside(corner, hole) or near(corner, hole, 0.035) for hole in own)]

    def wanted(centre):
        return (any(a <= centre[0] <= b and c <= centre[1] <= d for a, b, c, d in boxes.values())
                and not any(inside(centre, hole) for hole in own))
    return triangles(edges, own, free, wanted)


def triangles(edges, outlines, free, wanted):
    """Triangles over flat places that keep every given edge and outline, where `wanted(centre)` says so."""
    lines = list(edges)
    for outline in outlines:
        lines += zip(outline, outline[1:] + outline[:1])
    places = list(dict.fromkeys([place for line in lines for place in line] + free))
    number = {place: i for i, place in enumerate(places)}
    points, _, faces, came_from, _, _ = delaunay_2d_cdt(
        [Vector((x, y * ROUND_METRES)) for x, y in places], [(number[a], number[b]) for a, b in lines], [], 0, 1e-6)
    exact = [places[old[0]] if old else (point.x, point.y / ROUND_METRES) for point, old in zip(points, came_from)]
    made = []
    for face in faces:
        corners = [exact[i] for i in face]
        if wanted(tuple(sum(corner[k] for corner in corners) / len(corners) for k in (0, 1))):
            made.append(corners)
    return made
