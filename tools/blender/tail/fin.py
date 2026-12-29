"""The fixed fin with its dorsal fin, its foot on the body and its black de-ice boot."""
import math

from airframe.body import Body
from blender.tail import hinged, shape
from blender.tail.shape import between
from blender.tail.shell import FIN_FROM, Shell, fin_place, fin_paint

FRONT = shape.DORSAL[0][0]
SEAM = FIN_FROM + 0.005  # where the dorsal fin's grid ends and the fin's begins
# half width of the foot on the body: photos 005, 013 (its edge, laid on the body's skin); an estimate behind 17 m
FOOT = ((10.5, 0.03), (10.75, 0.12), (11.2, 0.17), (12.87, 0.208), (14.04, 0.219), (15.17, 0.278), (16.9, 0.385),
        (17.15, 0.36), (17.4, 0.27), (18.0, 0.19), (18.64, 0.10))
FOOT_HIGH = ((14.0, 0.13), (16.5, 0.20), (18.0, 0.13), (18.64, 0.03))
# rear edge of the boot, photo 005 corrected for the skin's distance from the middle plane; photos 010, 013, 015 agree
BOOT = shape.smooth((shape.BOOT_START, (16.66, 1.71), (17.04, 1.795), (17.376, 1.94), (17.68, 2.145), (17.92, 2.385),
                     (18.19, 2.71), (18.47, 3.125), (18.76, 3.545), (19.21, 4.17), (19.36, 4.37), (19.48, 4.52),
                     (19.63, 4.66), (19.79, 4.77), (19.91, 4.815), (20.02, 4.835)))
SHARES = (0.0, 0.125, 0.25, 0.375, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0)  # rows of the dorsal fin, those of KEYS below 1
BOOT_LIFT = 0.002
TOP_ROWS = (19.315, 19.345, 19.38, 19.425, 19.48, 19.54, 19.61, 19.69, 19.80, 19.94, 20.07, 20.18)
STEP = 0.14              # from the fin's rear edge under the rudder's horn to its rear edge above
# The rows from the front edge to the rudder: height at the front, height at the rear, rows up to the next one. A height
# at the front below 1 is a share of the way up the dorsal fin's end.
KEYS = ((0.0, 0.69, 4), (0.5, 0.962, 1), (0.6, 1.000, 4), (1.0, 1.19, 3), (1.69, 1.455, 9), (2.53, 2.45, 3),
        (2.90, 2.83, 1), (3.04, 2.945, 9), (4.10, 3.99, 1), (4.22, 4.085, 3), (4.52, 4.535, 0))
# The brackets of the rudder's hinges by the height of their edges at the gap: height of the rear corner and how far it
# reaches behind the hinge. The lowest is the narrow arm. Photos 005, 013, 019, 103.
BRACKETS = {0.962: (0.848, 0.165), 1.000: (0.886, 0.165), 1.19: (1.205, 0.07), 1.455: (1.395, 0.07),
            2.83: (2.835, 0.07), 2.945: (2.865, 0.07), 3.99: (3.995, 0.07), 4.085: (4.02, 0.07)}
RUDDER = hinged.Hinge(shape.fin_half, shape.RUDDER_GAP)
BODY = Body()


def body_top(x, side):
    """Height of the body's skin at a distance from the middle plane."""
    low, high = 0.2, 1.6
    for _ in range(40):
        middle = (low + high) / 2
        low, high = (middle, high) if BODY.outside((side, middle, x)) < 0 else (low, middle)
    return low


def foot(x):
    """The foot's section: (half width, height) of its top, where the fin's side begins, and of its edge on the body."""
    wide = max(between(FOOT, x), shape.fin_half(x, 0.75 if x > 17 else 0.95) + 0.006)
    base = body_top(x, wide)
    high = min(0.55 * (shape.outline(x) - base), between(FOOT_HIGH, x))
    return shape.fin_half(x, base + high), base + high, wide, base


def low_line(x):
    """How far the foot's top lies from the straight line between its ends beside the fin."""
    (x0, z0), (x1, z1) = (SEAM, foot(SEAM)[1]), RUDDER.edge(RUDDER.from_edge(KEYS[0][1]))
    return foot(x)[1] - z0 - (z1 - z0) * (x - x0) / (x1 - x0)


def front_point(height):
    """The place on the outline at a height above the dorsal fin's flat part."""
    if height >= shape.TIP_START[1]:
        return shape.top_lead(height), height
    if height >= shape.KINK[1]:
        return shape.fin_lead(height), height
    return between([(z, x) for x, z in shape.DORSAL[4:]], height), height


def side_rows():
    """Front and rear ends of the rows up to the rudder's horn, with the hinge place of each."""
    rows = []
    for (front, rear, parts), (front2, rear2, _) in zip(KEYS, KEYS[1:]):
        for k in range(parts):
            share = k / parts
            if front < 1.0:
                low, high = foot(SEAM)[1], shape.outline(SEAM)
                start = (SEAM, low + (high - low) * math.sin((front + (front2 - front) * share) * math.pi / 2))
            elif front == 1.0:
                start = front_point(shape.outline(SEAM) + (front2 - shape.outline(SEAM)) * share)
            else:
                start = front_point(front + (front2 - front) * share)
            spot = RUDDER.from_edge(rear + (rear2 - rear) * share)
            rows.append((start, RUDDER.edge(spot), spot))
    spot = RUDDER.from_edge(KEYS[-1][1])
    return rows + [(front_point(KEYS[-1][0]), RUDDER.edge(spot), spot)]


def columns(front, rear, low=0.0):
    """Points of a row: 7 faces to the boot's rear edge, 13 to the step, 3 to the rear edge. `low` bends the row down to
    the foot near the body."""
    whole, step = rear[0] - front[0], (rear[0] - STEP - front[0]) / (rear[0] - front[0])
    boot = shape.crossing(BOOT, front, rear) if front[0] >= shape.BOOT_START[0] - 0.001 else None
    if boot is None:
        boot = max(0.02, min(0.12, 0.02 + 0.2 * (shape.BOOT_START[0] - front[0]))) / whole
    boot = max(boot, 0.012 / whole)
    shares = [boot * (k / 7) ** 1.8 for k in range(7)]
    shares += [boot + (step - boot) * (k / 13) ** 1.15 for k in range(13)] + [step, step + (1 - step) / 2, 1.0]
    points = []
    for share in shares:
        x = front[0] + whole * share
        z = front[1] + (rear[1] - front[1]) * share
        bend = low if low == 1.0 else low * (1 - share ** 3)
        points.append((x, z + bend * low_line(x) if low else z))
    return points


def skins(shell, boot, grid, first_boot, last_boot, side):
    """The painted side behind the boot, and the boot as a sheet of its own on the leading edge of some rows."""
    lift = [[(x, z, side * shape.fin_half(x, z)) for x, z in row] for row in grid]
    shell.patch([row[7:] for row in lift], (0, 0, side), side=side)
    for bare in (lift[:first_boot + 1], lift[last_boot:]):
        shell.patch([row[:8] for row in bare], (-0.2, 0.2, side), side=side)
    raised = []
    for row, flat in zip(lift[first_boot:last_boot + 1], grid[first_boot:last_boot + 1]):
        sheet = [(x - BOOT_LIFT * (1 - k / 7), z + BOOT_LIFT * (1 - k / 7), up + side * BOOT_LIFT * (k > 0))
                 for k, (x, z, up) in enumerate(row[:8])]
        raised.append(sheet + [(*flat[7], row[7][2])])
    boot.patch([row[:8] for row in raised], (-0.6, 0.2, side), "DEICE_BOOT", side)
    boot.patch([row[7:] for row in raised], (1, -0.3, 0), "DEICE_BOOT", side)


def top_rows():
    """The rows above the rudder's horn cut, which end at the horn's gap."""
    heights = [shape.between(shape.TOP, x) for x in TOP_ROWS]
    return [(front_point(z), (shape.on_line(shape.HORN_GAP, z)[0] + STEP, z)) for z in heights]


def dorsal_and_foot(shell, side):
    """The dorsal fin ahead of the fin's rows, and the foot along both."""
    ahead = [FRONT, 10.56, 10.64, 10.75, 10.95, 11.2, 11.6, 12.1, 12.6, 12.87, 13.1, 13.35, 13.7, 14.05, 14.4, 14.8,
             15.2, 15.6, 15.82, 15.94, SEAM]
    grid = []
    for x in ahead:
        low, high = foot(x)[1], shape.outline(x)
        heights = [low + (high - low) * math.sin(share * math.pi / 2) for share in SHARES]
        grid.append([(x, z, side * shape.fin_half(x, z)) for z in heights])
    shell.patch(grid, (0, 0.2, side), side=side)
    front, rear = (SEAM, foot(SEAM)[1]), RUDDER.edge(RUDDER.from_edge(KEYS[0][1]))
    rows = []
    for x in ahead + [x for x, _ in columns(front, rear, 1.0)][1:]:
        narrow, top, wide, base = foot(x)
        turns = [math.pi / 2 * k / 5 for k in range(6)]
        rows.append([(x, top + 0.003 - (top - base) * math.sin(t), side * (wide - (wide - narrow) * math.cos(t)))
                     for t in turns] + [(x, base - 0.03, side * wide)])
        rows[-1][0] = (x, top, side * narrow)
    shell.patch(rows, (0, 0.4, side), side=side)
    return rows


def build(into):
    """Makes TAIL_FIN and TAIL_FIN_BOOT."""
    shell, boot = Shell(fin_place, fin_paint), Shell(fin_place, fin_paint)
    rows = side_rows()
    grid = []
    for front, rear, _ in rows:
        grid.append(columns(front, rear, max(0.0, 1 - len(grid) / 8)))
    first_boot = sum(part for _, _, part in KEYS[:4])
    above = [grid[-1]] + [columns(front, rear) for front, rear in top_rows()]
    for side in (1, -1):
        skins(shell, boot, grid, first_boot, len(grid), side)
        skins(shell, boot, [row[:21] for row in above], 0, 10, side)
        feet = dorsal_and_foot(shell, side)
        shell.patch([[point, (point[0], point[1], 0.0)] for point in feet[-1]], (1, 0, 0), side=side)
    close(shell, rows, grid, above)
    return shell.make("TAIL_FIN", into), boot.make("TAIL_FIN_BOOT", into)


def close(shell, rows, grid, above):
    """The faces nobody looks at for long: the rear end above the horn cut, the ledge under it, and the cove."""
    half = shape.fin_half
    shell.bridge([(*row[20], half(*row[20])) for row in above], (1, 0, 0), "PAINT_GREY")
    shell.bridge([(*spot, half(*spot)) for spot in above[-1][:21]], (0, 1, 0))
    last = rows[-1][2]
    hinged.open_end(shell, RUDDER, last, [(*spot, half(*spot)) for spot in grid[-1][20:22]], (0, 1, 0))
    shell.bridge(RUDDER.cove(rows[0][2], 1)[1:3], (0, 1, 0), "PAINT_GREY")
    edge, brackets, below = [], set(), None
    for i, (_, rear, spot) in enumerate(rows):
        known = next((end for z, end in BRACKETS.items() if abs(z - rear[1]) < 1e-6), None)
        edge.append([spot, RUDDER.at(*known) if known else None])
        if known and below is None:
            below = i
        elif known:  # the upper edge: rows between the two edges lie between their corners
            brackets |= set(range(below, i))
            low, high = edge[below][1], edge[i][1]
            for k in range(below + 1, i):
                share = (k - below) / (i - below)
                edge[k][1] = tuple(a + (b - a) * share for a, b in zip(low, high))
            below = None
    hinged.fixed_edge(shell, RUDDER, edge, brackets)
