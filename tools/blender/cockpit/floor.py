"""The floor: carpet, black heel plates, the boxes between the rudder pedals that hold the column's linkage, the wall in
front of the feet. Places from photos 031 and 035 through their cameras; what is hidden there is an estimate."""
from blender.cockpit import wall
from blender.cockpit.details import screw, text
from blender.cockpit.names import BLUE, LINING
from blender.cockpit.places import DOORWAY, FLOOR, KNEE, RACK_Y, SIDES, WALL_Y
from blender.cockpit.shapes import Solid, frame, place

FEET_WALL_Y = -1.215
PLATE_FRONT, PLATE_REAR = -1.225, -1.925    # the black heel plates: photo 035


def carpet(solid):
    """Carpet from side to side behind the heel plates and back to the door, with a metal strip at the doorway."""
    solid.box((2 * KNEE, PLATE_REAR - WALL_Y, 0.012), "CARPET", place((0, (PLATE_REAR + WALL_Y) / 2, FLOOR - 0.006)),
              0.0)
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
        for x0, x1 in ((0.235, 0.415), (0.590, KNEE - 0.012)):
            ys = [PLATE_REAR + (PLATE_FRONT - PLATE_REAR) * i / 8 for i in range(9)]
            edge = [(side * min(x1, reach(y)), y) for y in ys]
            ring = [(side * x0, PLATE_FRONT), (side * x0, PLATE_REAR)] + edge
            solid.plate(ring if side > 0 else ring[::-1], 0.006, "RUBBER", place((0, 0, FLOOR + 0.004)), 0.002, 1)
            for i in range(9):
                y = -1.33 - 0.032 * i
                end = min(x1, reach(y)) - 0.015
                solid.box((end - x0 - 0.015, 0.008, 0.0024), "RUBBER",
                          place((side * (x0 + 0.015 + end) / 2, y, FLOOR + 0.0048)), 0)
            for y in (PLATE_FRONT - 0.03, PLATE_REAR + 0.02):
                for x in (x0 + 0.015, min(x1, reach(y)) - 0.015):
                    screw(solid, place((side * x, y, FLOOR + 0.004)))
        solid.box((0.180, 0.55, 0.006), "BARE_METAL", place((side * 0.500, -1.93, FLOOR + 0.0005)), 0.002, 1)


def under_floor(solid):
    """The dark plate below everything in front of the carpet, as wide as the body there."""
    ys = [FEET_WALL_Y + 0.030 + (PLATE_REAR - 0.020 - FEET_WALL_Y - 0.030) * i / 8 for i in range(9)]
    right = [(wall.half_width(y, FLOOR - 0.008, 0.045), y) for y in ys]
    solid.plate([(-x, y) for x, y in right] + right[::-1], 0.008, "PANEL_DARK", place((0, 0, FLOOR - 0.006)))


def linkage_box(solid, side):
    """The blue box between a pilot's pedals. In plan it narrows and leans towards the middle as it comes back."""
    def ring(y, x0, x1, top, soft):
        line = [(x0, FLOOR), (x1, FLOOR), (x1, top - soft), (x1 - soft * 0.3, top - soft * 0.3), (x1 - soft, top),
                (x0 + soft, top), (x0 + soft * 0.3, top - soft * 0.3), (x0, top - soft)]
        points = [(side * x, y, z) for x, z in line]
        return points if side < 0 else points[::-1]
    rows = [(-1.215, 0.440, 0.630, -0.600, 0.012), (-1.500, 0.415, 0.560, -0.600, 0.012),
            (-1.770, 0.375, 0.525, -0.602, 0.012), (-1.812, 0.372, 0.520, -0.612, 0.012),
            (-1.838, 0.370, 0.518, -0.636, 0.012), (-1.848, 0.370, 0.517, -0.670, 0.012)]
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
    rows = [FLOOR + (-0.080 - FLOOR) * i / 8 for i in range(9)]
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
    ground.thing("COCKPIT_FLOOR", into)
    front = Solid()
    feet_wall(front)
    front.thing("COCKPIT_FEET_WALL", into)
    for side in SIDES:
        tag, box = "L" if side < 0 else "R", Solid()
        linkage_box(box, side)
        box.thing("COCKPIT_LINKAGE_BOX_" + tag, into, sharp=50)
        lean = frame((side * 0.450, -1.8435, -0.655), (0, -1, 0.30))
        text(into, "PEDAL_ADJ_" + tag, "PEDAL ADJ\nFWD   AFT", 0.0085, lean, style="boxed")
    trim = Solid()
    trim.box((2 * KNEE, 0.006, 0.010), LINING, place((0, PLATE_REAR - 0.002, FLOOR + 0.002)), 0.001, 1)
    trim.box((0.30, 0.012, 0.004), "BARE_METAL", place((0, RACK_Y + 0.01, FLOOR + 0.001)), 0.001, 1)
    trim.thing("COCKPIT_FLOOR_STRIPS", into)
