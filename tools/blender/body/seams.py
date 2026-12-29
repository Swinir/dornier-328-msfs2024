"""All joints, rivet rows and fastener rows of the body's skin. Places were measured through the solved cameras of the
photos named; "drawing" is the Dornier test cell drawing in NASA CP-10103, page 36."""
from blender.body import grid, ice_plates, openings, ports, sheets, surface, trims
from blender.body.rows import Ground, across, closed, level, ring, row

FRAME, FRAME_23 = 0.395, 8.035  # frame pitch and one frame, drawing
RING_JOINT = 7.680              # drawing: 0.19 m behind window 4; not made out in photos
LAP = ((2.95, -0.645), (8.60, -0.645), (13.80, -0.655), (14.84, -0.600), (16.40, -0.590))  # 005, 006, 008, 009, 013
UPPER_JOINT = ((3.35, 0.410), (13.60, 0.410))  # drawing
DORSAL_EDGE = ((12.60, 0.940), (16.90, 0.720), (18.30, 0.640))  # foot of the dorsal fin and the fin: 005, 019
CROSS_JOINTS = ((3.97, 3.97), (5.38, 5.31), (6.66, 6.48))  # of the wing fairing, at the top and the edge; 7 photos
GEAR_JOINTS = (6.440, 11.910, 12.275)  # rings of the gear fairing: 019, 020; it ends at the first and last: 005
TAIL_JOINT = 18.500                              # 005, 010, 013, 015
RADOME = ((0.560, 0.0), (0.575, 0.5), (0.625, 0.8), (0.610, 1.0))  # leans a little: ten photos
# Panels: corners as (metres behind the nose, height), on the sides given; radius of the corners; whether a row of
# screws runs inside the edge (an estimate: none is sharp in a photo).
PANELS = {
    "FAIRING_A": ((-1, 1), ((7.500, -1.012), (7.805, -1.022), (7.905, -1.462), (7.595, -1.458)), 0.060, True),   # 005
    "FAIRING_B": ((-1, 1), ((7.980, -0.893), (8.435, -0.888), (8.550, -1.481), (8.088, -1.477)), 0.070, True),   # 005
    # Behind the wheel opening: top and rear edge 005; front and lower edge 090, where the doors are closed.
    "FAIRING_C": ((-1, 1), ((9.562, -0.885), (10.230, -0.893), (10.335, -1.480), (9.600, -1.480)), 0.070, False),
    "NOSE": ((-1, 1), ((1.450, -1.070), (1.690, -1.080), (1.810, -1.250), (1.550, -1.250)), 0.035, True),  # 005, 006
    # Under the right side: its front edge and lower corner are seen in 082 and 089, the rest is a guess. It may be the
    # ground air connection's door.
    "BELLY": ((1,), ((7.480, -1.505), (7.780, -1.550), (7.800, -1.635), (7.500, -1.580)), 0.030, True),
    # The lavatory's service door: 090 shows an outline, the servicing page of the operating manual the place.
    "LAVATORY": ((1,), ((13.600, -1.090), (13.840, -1.080), (13.840, -1.300), (13.600, -1.310)), 0.040, False),
    "TAIL": ((-1, 1), ((18.560, 0.260), (19.120, 0.320), (19.140, -0.020), (18.560, -0.150)), 0.035, True),  # 005, 013
}


def _frames():
    """One flush row on every frame of the cabin and the rear body, where no fairing covers it."""
    lines = []
    for number in range(-12, 25):
        back = FRAME_23 + FRAME * number
        if abs(back - RING_JOINT) < 0.1:
            continue
        top = openings.fairing_edge(back, -0.030) if 2.8 < back < 12.6 else 0.03
        if back >= 12.6:
            top = surface.at_height(back, surface.between(DORSAL_EDGE, back) - 0.050, 1)[1]
        low = surface.LOWER - 0.035 if 6.3 < back < 12.4 else 1.0
        lines += [across(ring(back, top, low), side) for side in (-1, 1)]
    return lines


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
    lines = {
        "flush": _frames() + [closed(grid.flat(openings.door(name, grow=0.066))) for name in openings.DOORS]
        + [closed(roof_hatch(-0.025))],
        "flush double": [level(UPPER_JOINT, side) for side in sides],
        "seam riveted": [across(ring(RING_JOINT, openings.fairing_edge(RING_JOINT, -0.030), low - 0.035), side)
                         for side in sides],
        "lap": [level(LAP, side) for side in sides],
        "sealant": [_fairing_edge(side) for side in sides]
        + [across([(back, low + 0.007) for back in grid.steps([(GEAR_JOINTS[0], 0.1), (GEAR_JOINTS[-1], None)])], side)
           for side in sides],
        "fasteners": [_fairing_edge(side, 0.045) for side in sides],
        "seam": _fairing_joints() + [closed(outline) for outline in (*panels, cover, hatch)]
        + [across(ring(back, low + 0.007, 1.0), side) for back in GEAR_JOINTS for side in sides]
        + [across(ring(TAIL_JOINT, 0.14, 1.0), side) for side in sides]
        + [across(list(RADOME), side) for side in sides]
        + [closed(grid.flat(openings.pane("SIDE", side, grow=0.072))) for side in sides],  # 005
        "screws": [closed(outline) for outline in inner]
        + [closed(grid.flat(openings.pane(name, side, grow=0.026))) for name in ("FRONT", "SIDE") for side in sides]
        + [across([(back + 0.030, v) for back, v in RADOME], side) for side in sides],
    }
    for kind, some in lines.items():
        row("BODY_ROWS_" + kind.upper().replace(" ", "_"), some, kind, ground, into)


def roof_hatch(grow=0.0):
    """The escape hatch over the cockpit: 0.494 by 0.522 m (type certificate EASA.A.096); place from six photos."""
    front, rear, half = 2.850 - grow, 3.372 + grow, 0.247 + grow
    long = surface.place(3.1, 0.05).x / 0.05  # metres for one unit of `round` near the top
    plan = openings.fine(openings.rounded([(front, -half), (rear, -half), (rear, half), (front, half)], 0.06, 5), 0.08)
    return [(back, right / long) for back, right in plan]


def _plates(into, things):
    """The bolts of the ice plates: along the edge and in rows across, 005 (heights -0.24, -0.47, -0.70, -0.96)."""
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
    _skin(Ground([things["BODY_SKIN_FRONT"], things["BODY_SKIN_REAR"]], [*holes.values(), *covered]), into)
    _plates(into, things)
    _doors(into, things)
