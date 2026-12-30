"""The floor: carpet, black heel plates, the boxes between the rudder pedals that hold the column's linkage, the wall in
front of the feet. Places from photos 031 and 035 through their cameras; what is hidden there is an estimate."""
import math

from blender.cockpit import wall
from blender.cockpit.details import screw, text
from blender.cockpit.names import BLUE, LINING
from blender.cockpit.places import DOORWAY, FLOOR, KNEE, RACK_Y, SIDES, WALL_Y
from blender.cockpit.shapes import Solid, frame, place

FEET_WALL_Y = -1.215
WELL_TOP = -0.784                    # of the covers over the gear's well, 11 mm above its roof
CROSS_BOX = (0.382, -1.272, -1.520)  # half width, front and rear
REAR_END = -2.085                    # of these covers; the carpet begins under their edge
BOX_HALF, PLINTH, PLINTH_HALF = 0.260, -0.962, 0.286
PLATE_FRONT, PLATE_REAR = -1.225, -1.925    # the black heel plates: photo 035


def carpet(solid):
    """Carpet from side to side behind the heel plates and back to the door, with a metal strip at the doorway."""
    solid.box((2 * KNEE, REAR_END + 0.005 - WALL_Y, 0.012), "CARPET",
              place((0, (WALL_Y + REAR_END + 0.005) / 2, FLOOR - 0.006)), 0.0)
    for side in SIDES:      # beside the covers over the gear's well
        solid.box((KNEE - 0.270, PLATE_REAR - REAR_END, 0.012), "CARPET",
                  place((side * (KNEE + 0.270) / 2, (PLATE_REAR + REAR_END) / 2, FLOOR - 0.006)), 0.0)
    solid.box((2 * DOORWAY, 0.050, 0.006), "BARE_METAL", place((0, WALL_Y + 0.030, FLOOR + 0.002)), 0.002, 1)
    for x in (-0.28, -0.14, 0.0, 0.14, 0.28):
        screw(solid, place((x, WALL_Y + 0.030, FLOOR + 0.005)))
    solid.box((0.300, 0.400, 0.004), "RUBBER", place((0, -2.93, FLOOR + 0.0015)), 0.0015, 1)


def reach(y):
    """How far out the floor goes near the nose, where the body gets narrow."""
    return wall.half_width(y, FLOOR)


def heel_plates(solid):
    """Black plates under the pilots' feet, one on each side of the box, turned up at the front."""
    for side in SIDES:
        for x0, x1 in ((0.289, 0.415), (0.590, KNEE - 0.012)):
            front = CROSS_BOX[2] - 0.002 if x0 < 0.4 else PLATE_FRONT
            ys = [PLATE_REAR + (front - PLATE_REAR) * i / 8 for i in range(9)]
            edge = [(side * min(x1, reach(y)), y) for y in ys]
            ring = [(side * x0, front), (side * x0, PLATE_REAR)] + edge
            solid.plate(ring if side > 0 else ring[::-1], 0.006, "RUBBER", place((0, 0, FLOOR + 0.004)), 0.002, 1)
            for i in range(9):
                y = -1.33 - 0.032 * i
                if y > front - 0.015:
                    continue
                end = min(x1, reach(y)) - 0.015
                solid.box((end - x0 - 0.015, 0.008, 0.0024), "RUBBER",
                          place((side * (x0 + 0.015 + end) / 2, y, FLOOR + 0.0048)), 0)
            for y in (front - 0.03, PLATE_REAR + 0.02):
                for x in (x0 + 0.015, min(x1, reach(y)) - 0.015):
                    screw(solid, place((side * x, y, FLOOR + 0.004)))
        solid.box((0.180, 0.55, 0.006), "BARE_METAL", place((side * 0.500, -1.93, FLOOR + 0.0005)), 0.002, 1)


def under_floor(solid):
    """The dark plate below everything in front of the carpet, as wide as the body there."""
    ys = [FEET_WALL_Y + 0.030 + (PLATE_REAR - 0.020 - FEET_WALL_Y - 0.030) * i / 8 for i in range(9)]
    right = [(wall.half_width(y, FLOOR - 0.008, 0.045), y) for y in ys]
    wide, front, rear = CROSS_BOX
    inner = [(0.280, ys[-1]), (0.280, rear + 0.004), (wide - 0.008, rear + 0.004), (wide - 0.008, front - 0.004),
             (0.280, front - 0.004), (0.280, ys[0])]      # open over the gear's well
    ring = inner + right
    solid.plate(ring[::-1], 0.004, "PANEL_DARK", place((0, 0, FLOOR - 0.006)))
    solid.plate([(-x, y) for x, y in ring], 0.004, "PANEL_DARK", place((0, 0, FLOOR - 0.006)))


def well_covers(solid):
    """The covers over the nose gear's well: a box in line with the pedestal and on both sides of its foot, a
    cross box under the inner pedals, where the gear's stay is widest, and a low plinth. The gear part's outline is in
    .local/parts/gear/well_and_floor.md. Photos 031 and 035 show a flat floor there: what the gear needs decided.
    They are sheets, open below, because one can look up into the well from outside."""
    line = [(-1.215, WELL_TOP), (-1.800, WELL_TOP), (-1.815, -0.838), (-1.915, -0.850), (-1.975, -0.918),
            (-2.084, -0.953), (REAR_END, PLINTH - 0.004)]
    wide, front, rear = CROSS_BOX
    out = PLINTH_HALF
    for (y0, z0), (y1, z1) in zip(line, line[1:]):
        solid.add([(-BOX_HALF, y0, z0), (BOX_HALF, y0, z0), (BOX_HALF, y1, z1), (-BOX_HALF, y1, z1)], [(3, 2, 1, 0)],
                  BLUE)
    top, foot = WELL_TOP, FLOOR - 0.004
    for side in SIDES:
        def sheet(points, face, material=BLUE):
            """One flat piece, drawn for the right side and seen from the direction it is listed for."""
            solid.add([(side * x, y, z) for x, y, z in points], [face if side > 0 else face[::-1]], material)
        behind = [(rear, WELL_TOP)] + line[1:] + [(rear, PLINTH - 0.004)]
        ahead = [(-1.215, WELL_TOP), (front, WELL_TOP), (front, PLINTH - 0.004), (-1.215, PLINTH - 0.004)]
        for edge in (ahead, behind):
            sheet([(BOX_HALF, y, z) for y, z in edge], tuple(range(len(edge))))
        sheet([(BOX_HALF, rear, top), (wide, rear, top), (wide, front, top), (BOX_HALF, front, top)], (0, 1, 2, 3))
        sheet([(wide, rear, top), (wide, rear, foot), (wide, front, foot), (wide, front, top)], (0, 1, 2, 3))
        for y, face in ((rear, (5, 4, 3, 2, 1, 0)), (front, (0, 1, 2, 3, 4, 5))):
            sheet([(x, y, z) for x, z in ((BOX_HALF, top), (wide, top), (wide, foot), (out, foot),
                                          (out, PLINTH - 0.004), (BOX_HALF, PLINTH - 0.004))], face)
        y1 = REAR_END
        for a, b in ((-1.215, front), (rear, y1)):
            sheet([(BOX_HALF, b, PLINTH), (out, b, PLINTH), (out, a, PLINTH), (BOX_HALF, a, PLINTH)], (0, 1, 2, 3),
                  "PANEL_DARK")
            sheet([(out, b, PLINTH), (out, b, foot), (out, a, foot), (out, a, PLINTH)], (0, 1, 2, 3), "PANEL_DARK")
        sheet([(0, y1, PLINTH), (out, y1, PLINTH), (out, y1, foot), (0, y1, foot)], (3, 2, 1, 0), "PANEL_DARK")


def linkage_box(solid, side):
    """The blue box between a pilot's pedals. In plan it narrows and leans towards the middle as it comes back."""
    quarter = [math.pi / 2 * i / 7 for i in range(8)]

    def ring(y, x0, x1, top, soft=0.026):
        line = [(x0, FLOOR), (x1, FLOOR)]
        line += [(x1 - soft + soft * math.cos(turn), top - soft + soft * math.sin(turn)) for turn in quarter]
        line += [(x0 + soft - soft * math.sin(turn), top - soft + soft * math.cos(turn)) for turn in quarter]
        points = [(side * x, y, z) for x, z in line]
        return points if side < 0 else points[::-1]
    rows = [(-1.215, 0.440, 0.630, -0.600), (-1.500, 0.415, 0.560, -0.600)]
    rows += [(-1.770 - 0.078 * math.sin(turn), 0.375 - 0.005 * math.sin(turn), 0.525 - 0.008 * math.sin(turn),
              -0.602 - 0.068 * (1 - math.cos(turn))) for turn in quarter]
    solid.loft([ring(*row) for row in rows][::-1], BLUE, caps=(True, True))
    # the pedal adjuster at the rear: a round cover with a crank in it
    face = frame((side * 0.480, -1.848, -0.780), (0, -1, 0))
    solid.lathe([(0.026, 0), (0.026, 0.003), (0.022, 0.004), (0.020, 0.001), (0, 0.001)], "PLASTIC_BLACK", face, 20)
    solid.tube([face @ v for v in (place((0, 0, 0)).translation, place((0, 0, 0.018)).translation,
                                   place((0.0, -0.028, 0.022)).translation)], [0.004] * 3, "STEEL", sides=8)
    for x, z in ((0.390, -0.72), (0.390, -0.97), (0.500, -0.97)):
        screw(solid, frame((side * x, -1.848, z), (0, -1, 0)))


def feet_wall(solid):
    """The blue wall behind the pedals and under the main panel, up to the lining on both sides."""
    for side in SIDES:      # below the covers over the gear's well it is open in the middle
        low = [wall.half_width(FEET_WALL_Y, z, 0.045) for z in (FLOOR, WELL_TOP - 0.004)]
        solid.add([(side * 0.250, FEET_WALL_Y, FLOOR), (side * low[0], FEET_WALL_Y, FLOOR),
                   (side * low[1], FEET_WALL_Y, WELL_TOP - 0.004), (side * 0.250, FEET_WALL_Y, WELL_TOP - 0.004)],
                  [(0, 1, 2, 3) if side > 0 else (3, 2, 1, 0)], BLUE)
    rows = [WELL_TOP - 0.004 + (-0.080 - WELL_TOP + 0.004) * i / 8 for i in range(9)]
    points, faces = [], []
    for z in rows:
        wide = wall.half_width(FEET_WALL_Y, z, 0.045)
        points += [(-wide, FEET_WALL_Y, z), (wide, FEET_WALL_Y, z)]
    for i in range(len(rows) - 1):
        faces.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
    solid.add(points, faces, BLUE)
    solid.box((1.36, 0.040, 0.050), "PANEL_DARK", place((0, FEET_WALL_Y - 0.03, -0.320)), 0.006, 1)
    for i, x in enumerate((-0.42, -0.385, -0.26, 0.26, 0.385, 0.42)):   # cable bundles along the wall: estimate
        solid.tube([(x, FEET_WALL_Y - 0.02, -0.14), (x, FEET_WALL_Y - 0.035, -0.30),
                    (x * 0.96, FEET_WALL_Y - 0.03, -0.55 - 0.02 * i)], [0.011] * 3, "BLACK", sides=8)


def build(into):
    """Everything under and in front of the feet."""
    ground = Solid()
    carpet(ground)
    heel_plates(ground)
    under_floor(ground)
    well_covers(ground)
    ground.thing("COCKPIT_FLOOR", into)
    front = Solid()
    feet_wall(front)
    front.thing("COCKPIT_FEET_WALL", into)
    for side in SIDES:
        tag, box = "L" if side < 0 else "R", Solid()
        linkage_box(box, side)
        box.thing("COCKPIT_LINKAGE_BOX_" + tag, into, sharp=50)
        face = frame((side * 0.450, -1.8485, -0.693), (0, -1, 0))
        text(into, "PEDAL_ADJ_" + tag, "PEDAL ADJ\nFWD   AFT", 0.0085, face, style="boxed")
    trim = Solid()
    for side in SIDES:
        trim.box((KNEE - 0.270, 0.006, 0.010), LINING,
                 place((side * (KNEE + 0.270) / 2, PLATE_REAR - 0.002, FLOOR + 0.002)), 0.001, 1)
    trim.box((0.30, 0.012, 0.004), "BARE_METAL", place((0, RACK_Y + 0.01, FLOOR + 0.001)), 0.001, 1)
    trim.thing("COCKPIT_FLOOR_STRIPS", into)
