"""All joints, rivet rows and fastener rows of the body's skin. Places were measured through the solved cameras of the
photos named; "drawing" is the Dornier test cell drawing in NASA CP-10103, page 36."""
from blender.body import grid, ice_plates, openings, ports, sheets, surface, trims
from blender.body.rows import Ground, across, closed, level, ring, row, wobble

FRAME, FRAME_23 = 0.395, 8.035  # frame pitch and one frame, drawing
RING_JOINT = 7.680              # drawing: 0.19 m behind window 4; not made out in photos
STRAIGHT = 0.0008               # the most a joint along the side may stray from a smooth curve, in metres
LAP = ((2.95, -0.645), (8.60, -0.645), (13.80, -0.655), (14.84, -0.600), (16.40, -0.590))  # 005, 006, 008, 009, 013
UPPER_JOINT = ((3.35, 0.410), (13.60, 0.410))  # drawing
DORSAL_EDGE = ((12.60, 0.940), (16.90, 0.720), (18.30, 0.640))  # foot of the dorsal fin and the fin: 005, 019
CROSS_JOINTS = ((3.97, 3.97), (5.38, 5.31), (6.66, 6.48))  # of the wing fairing, at the top and the edge; 7 photos
GEAR_JOINTS = (6.440, 11.910, 12.275)  # rings of the gear fairing: 019, 020; it ends at the first and last: 005
# Behind windows 9 and 10 on the left, from the windows' places on 7751434: two ring joints. The first has a row on each
# side, in place of the frames at 12.775 and 13.170.
REAR_JOINTS, REAR_ROWS = (12.900, 13.430), (12.680, 13.040)
# The tail cone, through the solved camera of 013 (its left side; the right side's joints are seen on 8634856): the
# joint climbs the side, runs back along it and goes over the top; then two rings.
CONE_JOINT = ((18.375, 1.0), (18.394, 0.677), (18.439, 0.543), (18.503, 0.424), (18.809, 0.419), (19.095, 0.410),
              (19.089, 0.336), (19.080, 0.251), (19.064, 0.140))
CONE_RING, CONE_ROW = 19.515, 20.165
CONE_LINES = (((19.140, 0.333), (19.500, 0.368)), ((19.610, 0.249), (20.310, 0.320)))
RADOME = ((0.560, 0.0), (0.575, 0.5), (0.625, 0.8), (0.610, 1.0))  # leans a little: ten photos
# Panels: corners as (metres behind the nose, height), on the sides given; radius of the corners; whether a row of
# screws runs inside the edge (an estimate: none is sharp in a photo).
PANELS = {
    "FAIRING_A": ((-1, 1), ((7.500, -1.012), (7.805, -1.022), (7.905, -1.462), (7.595, -1.458)), 0.060, True),   # 005
    "FAIRING_B": ((-1, 1), ((7.980, -0.893), (8.435, -0.888), (8.550, -1.481), (8.088, -1.477)), 0.070, True),   # 005
    # Behind the wheel opening: top and rear edge 005; front and lower edge 090, where the doors are closed.
    "FAIRING_C": ((-1, 1), ((9.562, -0.940), (10.230, -0.948), (10.335, -1.480), (9.600, -1.480)), 0.070, False),
    "NOSE": ((-1, 1), ((1.450, -1.070), (1.690, -1.080), (1.810, -1.250), (1.550, -1.250)), 0.035, True),  # 005, 006
    # Under the right side: its front edge and lower corner are seen in 082 and 089, the rest is a guess. It may be the
    # ground air connection's door.
    "BELLY": ((1,), ((7.480, -1.505), (7.780, -1.550), (7.800, -1.635), (7.500, -1.580)), 0.030, True),
    # The lavatory's service door: 090 shows an outline, the servicing page of the operating manual the place.
    "LAVATORY": ((1,), ((13.600, -1.090), (13.840, -1.080), (13.840, -1.300), (13.600, -1.310)), 0.040, False),
    "POWER": ((-1,), ((2.380, -0.770), (2.670, -0.770), (2.670, -0.880), (2.380, -0.880)), 0.028, False),  # 005
    # The auxiliary power unit's door: left only, 013 through its solved camera; no photo shows one on the right.
    "TAIL": ((-1,), ((18.668, 0.225), (19.113, 0.262), (19.150, -0.050), (18.575, -0.165)), 0.030, False),
}


def _frames():
    """One flush row on every second frame of the cabin and the rear body, where no fairing covers it. The aircraft
    is riveted on every frame, but no side view here shows those rows, and one on each made it look patched (#164):
    how many to draw is an estimate."""
    lines = []
    for number in range(-12, 25, 2):
        back = FRAME_23 + FRAME * number
        if abs(back - RING_JOINT) < 0.1 or 12.7 < back < 13.3:
            continue
        lines += _over(back)
    return lines + [line for back in REAR_ROWS for line in _over(back)]


def _over(back):
    """A line round the body on each side, from under the wing fairing or the dorsal fin down."""
    top = openings.fairing_edge(back, -0.030) if 2.8 < back < 12.6 else 0.03
    if back >= 12.6:
        top = surface.at_height(back, surface.between(DORSAL_EDGE, back) - 0.050, 1)[1]
    low = surface.LOWER - 0.035 if 6.3 < back < 12.4 else 1.0
    return [across(ring(back, top, low), side) for side in (-1, 1)]


def _rear_joints():
    """The ring joints behind the cabin. On the right the first would run along the service door's rear edge, so it is
    drawn only over and under the door: how it really runs there is not known."""
    lines = _over(REAR_JOINTS[1]) + _over(REAR_JOINTS[0])
    (back, top), (_, low) = lines.pop()
    over, under = (surface.at_height(back, z, 1)[1] for z in (0.470, -1.145))
    return lines + [ring(back, top, over), ring(back, under, low)]


def _cone(ground, into):
    """The tail cone's joints on both sides and the rivets, plainly seen there; the door of the power unit is left."""
    both = [[(back + 0.032, v) for back, v in CONE_JOINT[:3]], [(back + 0.022, v) for back, v in CONE_JOINT[-3:]],
            ring(CONE_ROW, 0.050, 1.0)]
    left = [[(18.800, 0.463), (18.775, 0.640)], [(18.978, 0.470), (18.980, 0.625)]]  # stiffeners of the door
    lines = [across(line, side) for line in both for side in (-1, 1)] + [across(line, -1) for line in left]
    lines += [level(line, side) for line in CONE_LINES for side in (-1, 1)]
    lines += [level(((18.670, 0.138), (19.100, 0.156)), -1),
              closed(sheets.corners(PANELS["TAIL"][1], -1, 0.030, 0.022))]
    row("BODY_ROWS_CONE", lines, "dome", ground, into)


def _fairing_edge(side, above=0.0):
    """The lower edge of the wing fairing, or a line `above` metres above it."""
    marks = [(2.82, 0.15), (openings.FAIRING_EDGE[-1][0], None)]
    return across([(back, openings.fairing_edge(back, above)) for back in grid.steps(marks)], side)


def _fairing_joints():
    """The joints across the wing fairing go over the roof; the last one ends under the wing (006, 009)."""
    lines = []
    for high, low in CROSS_JOINTS:
        end = openings.fairing_edge(low)
        lines.append([(low, -end), (high, -end / 2), (high, end / 2), (low, end)])
    end = openings.fairing_edge(8.16)
    return lines + [across([(8.16, end * 0.45), (8.16, end)], side) for side in (-1, 1)]


def _skin(ground, into):
    """The rows on the skin itself, one object for each kind."""
    sides = (-1, 1)
    low = surface.LOWER
    panels = [sheets.corners(places, side, radius) for on, places, radius, _ in PANELS.values() for side in on]
    inner = [sheets.corners(places, side, radius, 0.022) for on, places, radius, screws in PANELS.values() if screws
             for side in on]
    inner.append(ports.oval(2.205, -0.140, -1, 0.146, 0.146, steps=20))
    cover = ports.oval(2.205, -0.140, -1, 0.190, 0.190, steps=20)  # a round cover, left: 005, 008, 010, 013, 015
    hatch = roof_hatch()
    gear = [across([(back, low + 0.007) for back in grid.steps([(GEAR_JOINTS[0], 0.1), (GEAR_JOINTS[-1], None)])], side)
            for side in sides]
    lines = {
        "flush": _frames() + [closed(grid.flat(openings.door(name, grow=0.066))) for name in openings.DOORS]
        + [closed(roof_hatch(-0.025))],
        "flush double": [level(UPPER_JOINT, side) for side in sides],
        "seam riveted": [across(ring(RING_JOINT, openings.fairing_edge(RING_JOINT, -0.030), low - 0.035), side)
                         for side in sides] + [across(ring(CONE_RING, 0.140, 1.0), side) for side in sides],
        "lap": [level(LAP, side) for side in sides],
        "sealant": [_fairing_edge(side) for side in sides] + gear,
        "fasteners": [_fairing_edge(side, 0.045) for side in sides],
        "seam": _fairing_joints() + [closed(outline) for outline in (*panels, cover, hatch)]
        + [across(ring(back, low + 0.007, 1.0), side) for back in GEAR_JOINTS for side in sides]
        + [across(list(CONE_JOINT), side) for side in sides] + _rear_joints()
        + [across(list(RADOME), side) for side in sides]
        + [closed(grid.flat(openings.pane("SIDE", side, grow=0.072))) for side in sides],  # 005
        "screws": [closed(outline) for outline in inner]
        + [closed(grid.flat(openings.pane(name, side, grow=0.026))) for name in ("FRONT", "SIDE") for side in sides]
        + [across([(back + 0.030, v) for back, v in RADOME], side) for side in sides],
    }
    _straight({"gear fairing": gear, "lap": lines["lap"]}, ground)
    for kind, some in lines.items():
        row("BODY_ROWS_" + kind.upper().replace(" ", "_"), some, kind, ground, into)


def _straight(lines, ground):
    """The joints along the side must run smoothly: a skin whose shape ripples there makes them zigzag (#164)."""
    for name, some in lines.items():
        worst = max(wobble(line, ground, 6.4, 12.3) for line in some)
        if worst > STRAIGHT:
            raise ValueError("the joint along the %s wavers %.1f mm" % (name, worst * 1000))


def roof_hatch(grow=0.0):
    """The escape hatch over the cockpit: 0.494 by 0.522 m (type certificate EASA.A.096); place from six photos."""
    front, rear, half = 2.850 - grow, 3.372 + grow, 0.247 + grow
    long = surface.place(3.1, 0.05).x / 0.05  # metres for one unit of `round` near the top
    plan = openings.fine(openings.rounded([(front, -half), (rear, -half), (rear, half), (front, half)], 0.06, 5), 0.08)
    return [(back, right / long) for back, right in plan]


def _plates(into, things):
    """The fasteners of the ice plates: along the edge and in rows across, 005 (heights -0.24, -0.47, -0.70,
    -0.96)."""
    for side, letter, window in ((-1, "L", openings.WINDOWS_LEFT[1]), (1, "R", openings.WINDOWS_RIGHT[1])):
        hole = grid.flat(openings.window(window, side, grow=0.030))
        ground = Ground([things["BODY_ICE_PLATE_" + letter]], [hole], ice_plates.THICK)
        inner = [(back, v % 2.0) for back, v in ice_plates.outline(side, inside=0.030)]
        front, rear = ice_plates.FRONT + 0.09, ice_plates.REAR - 0.09
        lines = [closed(inner)] + [level(((front, z), (rear, z)), side) for z in (-0.240, -0.470, -0.700)]
        low = abs(surface.signed(sheets.at(5.8, -0.93, side)[1]))
        lines += [across(ring(back, openings.fairing_edge(back, -0.090), low), side) for back in (5.530, 5.750, 6.160)]
        row("BODY_ROWS_ICE_PLATE_" + letter, lines, "bolts", ground, into)


def _doors(into, things):
    """A flush row just inside the edge of the three large doors; it moves with the door."""
    for name in ("ENTRANCE", "CARGO", "SERVICE"):
        leaf = things["BODY_DOOR_" + name]
        line = closed(grid.flat(openings.door(name, grow=-0.066)))
        row("BODY_ROWS_DOOR_" + name, [line], "flush", Ground([leaf]), into, parent=leaf)


def build(into, holes):
    """All rows. `holes` are the openings of the skin by name."""
    things = {thing.name: thing for thing in into.all_objects}
    covered = [openings.fine(ice_plates.outline(side), 0.02) for side in (-1, 1)]
    covered += [openings.fine(sheets.corners(places, side, 0.012), 0.02) for side, places in trims.PLATES.values()]
    covered += [grid.flat(openings.door(name, grow=0.042)) for name in ("EXIT_LEFT", "EXIT_RIGHT")]  # their bands
    ground = Ground([things["BODY_SKIN_FRONT"], things["BODY_SKIN_REAR"]], [*holes.values(), *covered])
    _skin(ground, into)
    _cone(ground, into)
    _plates(into, things)
    _doors(into, things)
