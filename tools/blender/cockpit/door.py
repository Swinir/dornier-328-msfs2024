"""The door to the cabin, both faces, and the lining of its opening.

One leaf, hinged on the right, that opens into the cockpit: research photos of two turboprops in
.local/parts/research/photos_inside/img. fr25449_p1410872.jpg shows it shut, from the cabin, fr24638_img_1122.jpg open,
along the right rack. Sizes are read off the first, about 3 cm; what the cockpit's side carries besides window
and louvres is an estimate. The cabin part builds the frame on its side of the opening.
"""
from mathutils import Vector

from blender import kit
from blender.cockpit import fit
from blender.cockpit.details import DARK, screw, text
from blender.cockpit.names import LINING
from blender.cockpit.places import CEILING_DOOR, DOORWAY, FLOOR, SIDES, WALL_Y
from blender.cockpit.rings import inset
from blender.cockpit.shapes import Solid, frame, place

CABIN = "PLASTIC_WHITE"
HINGE = (0.313, -3.588)          # x and y of the turning axis; the cabin's frame begins behind it
FAR, THICK = -0.323, 0.022       # the leaf's free edge, and how thick it is
LOW, TOP = FLOOR + 0.024, CEILING_DOOR - 0.006
CUT = 0.166                      # the upper corner beside the hinge is cut by 45 degrees
WINDOW = (-0.092, 0.092, 0.263, 0.357)        # left, right, foot and top of the pane
LOUVRES = (-0.300, 0.290, -0.930, -0.400)     # the field: left, right, foot, top
SLATS = 14                                    # in each of two columns
KNOB = (-0.284, 0.090)
FORWARD = Vector((0, 1, 0))


def panel(solid):
    """The leaf with the hole for its window, its edges rounded. Local axes: x and z as in the aircraft, y = 0 on the
    face towards the cockpit."""
    left, right, foot, head = WINDOW
    side, soft = HINGE[0], 0.003
    edge = [(FAR, LOW), (left, LOW), (right, LOW), (side, LOW), (side, foot), (side, head), (side, TOP - CUT),
            (side - CUT, TOP), (FAR, TOP), (FAR, head), (FAR, foot)]
    small = inset(edge, soft)
    hole = [(left, foot), (right, foot), (right, head), (left, head)]
    count, points = len(edge), []
    for ring, y in ((small, 0.0), (edge, -soft), (edge, soft - THICK), (small, -THICK)):
        points += [(x, y, z) for x, z in ring]
    points += [(x, y, z) for y in (0.0, -THICK) for x, z in hole]
    a, b, c, d = (4 * count + i for i in range(4))
    front = [(0, 1, a, 10), (1, 2, b, a), (2, 3, 4, b), (b, 4, 5, c), (10, a, d, 9), (9, d, c, 5, 6, 7, 8)]
    # the same faces on the cabin's side, by the numbers of its points
    rear = [tuple(i + 4 if i >= 4 * count else i + 3 * count for i in face[::-1]) for face in front]
    faces, names = [face[::-1] for face in front] + [face[::-1] for face in rear], [LINING] * 6 + [CABIN] * 6
    for j in range(3):
        for i in range(count):
            k = (i + 1) % count
            faces.append((j * count + i, j * count + k, (j + 1) * count + k, (j + 1) * count + i))
            names.append(CABIN if j == 2 else LINING)
    for i in range(4):
        k = (i + 1) % 4
        faces.append((a + k, a + i, a + i + 4, a + k + 4))
        names.append("BARE_METAL")
    solid.add(points, faces, LINING, slots=names)


def faces_of(solid, at, material):
    """What both faces have alike: the window's wide frame, the louvres and the round knob on its plate. `at` has x to
    the right as one looks at the face, y up and z out of it; `mirror` says which way the aircraft's x runs."""
    mirror = at.to_3x3().col[0].x
    left, right, foot, head = WINDOW
    middle = at @ place((mirror * (left + right) / 2, (foot + head) / 2, 0))
    half = ((right - left) / 2, (head - foot) / 2)

    def around(grow, soft):
        """The window's outline, made larger, with round corners."""
        wide, high = half[0] + grow, half[1] + grow
        return fit.rounded([(-wide, -high), (wide, -high), (wide, high), (-wide, high)], soft, 6)
    rows = ((0.0380, 0.0160, -0.001), (0.0380, 0.0160, 0.0026), (0.0376, 0.0156, 0.0036), (0.0366, 0.0146, 0.0042),
            (0.0020, 0.0060, 0.0042), (0.0008, 0.0048, 0.0036), (0.0000, 0.0040, 0.0022), (0.0000, 0.0040, -0.0100))
    solid.loft([[(x, y, z) for x, y in around(grow, soft)] for grow, soft, z in rows], "BARE_METAL", middle,
               caps=(False, False))
    for x in (-1, 0, 1):
        for y in (-1, 1):
            spot = place((x * (half[0] + 0.024), y * (half[1] + 0.019), 0.0042))
            screw(solid, middle @ spot, 0.0030, turn=70 * x + 25)
    x0, x1, z0, z1 = LOUVRES
    solid.box((x1 - x0 + 0.024, z1 - z0 + 0.030, 0.002), "TRIM_LIGHT",
              at @ place((mirror * (x0 + x1) / 2, (z0 + z1) / 2, 0)), 0.0005, 1)
    step, column = (z1 - z0) / SLATS, (x1 - x0) / 2
    for way in (-1, 1):
        middle = mirror * ((x0 + x1) / 2 + way * column / 2)
        solid.mark(column - 0.014, z1 - z0, "PANEL_DARK", at @ place((middle, (z0 + z1) / 2, 0.0014)))
        for i in range(SLATS):
            solid.box((column - 0.014, step * 0.90, 0.0030), material,
                      at @ place((middle, z0 + step * (i + 0.5), 0.0030), x=-7), 0.0011, 2)
    knob = at @ place((mirror * KNOB[0], KNOB[1], 0))
    ring = fit.rounded([(-0.030, -0.052), (0.030, -0.052), (0.030, 0.052), (-0.030, 0.052)], 0.026, 9)
    solid.plate(ring, 0.003, "BARE_METAL", knob @ place((0, 0, 0.0018)), 0.0010, 2)
    for y in (-0.041, 0.041):
        screw(solid, knob @ place((0, y, 0.0018)), 0.0030)
    solid.lathe([(0.0100, 0.001), (0.0100, 0.006), (0.0165, 0.009), (0.0175, 0.012), (0.0165, 0.017), (0.0120, 0.019),
                 (0.0050, 0.0185), (0, 0.0185)], "CHROME", knob, 20)


def leaf(into):
    """The door with everything on it, shut."""
    solid = Solid()
    panel(solid)
    front, rear = frame((0, 0, 0), FORWARD), frame((0, -THICK, 0), -FORWARD)
    faces_of(solid, front, LINING)
    faces_of(solid, rear, CABIN)
    pane = ((WINDOW[0] + WINDOW[1]) / 2, (WINDOW[2] + WINDOW[3]) / 2)
    glass = Solid()
    for out in (FORWARD, -FORWARD):
        glass.mark(WINDOW[1] - WINDOW[0], WINDOW[3] - WINDOW[2], "LAMP_GLASS",
                   frame(Vector((pane[0] - HINGE[0], -THICK / 2, pane[1])) + out * 0.001, out))
    for z in (-0.800, -0.250, 0.300):
        solid.lathe([(0, -0.045), (0.0050, -0.045), (0.0050, 0.045), (0, 0.045)], "STEEL",
                    place((HINGE[0] + 0.0045, 0.0045, z)), 10)
    solid.points = [point - Vector((HINGE[0], 0, 0)) for point in solid.points]
    made = solid.thing("COCKPIT_DOOR", into, None, (*HINGE, 0))
    kit.moves(made, "DOOR_COCKPIT", [(0, {}), (100, {"turn": ((0, 0, 1), -90)})])
    glass.thing("COCKPIT_DOOR_PANE", into, made)      # apart: the sim draws no decal on an object with glass
    text(into, "DOOR", "KEEP CLOSED IN FLIGHT", 0.011, place((0, HINGE[1], 0)) @ front @ place((0, 0.190, 0)), "plain",
         DARK, made)


def stop(solid):
    """The thin rubber lip behind the shut leaf that closes the gap round it, also along the cut corner."""
    y, side, edge = HINGE[1] - THICK - 0.0022, HINGE[0], DOORWAY - 0.0005
    middle, high = (CEILING_DOOR + LOW) / 2, CEILING_DOOR - LOW
    for x0, x1, tall in ((-edge, FAR + 0.0035, high), (side - 0.006, edge, high - CUT)):
        solid.box((x1 - x0, 0.0015, tall), "RUBBER", place(((x0 + x1) / 2, y, middle - (high - tall) / 2)), 0)
    for z0, z1, right in ((FLOOR + 0.003, LOW + 0.006, edge), (TOP - 0.006, CEILING_DOOR - 0.0005, side - CUT)):
        solid.box((right + edge, 0.0015, z1 - z0), "RUBBER", place(((right - edge) / 2, y, (z0 + z1) / 2)), 0)
    solid.box((CUT * 1.4142 + 0.020, 0.0015, 0.020), "RUBBER",
              place((side - CUT / 2 + 0.004, y, TOP - CUT / 2 + 0.004), y=45), 0)


def opening(into):
    """The sides, the top and the sill of the opening from the wall between the racks back to the cabin's frame."""
    solid, front, rear, top = Solid(), WALL_Y - 0.010, HINGE[1] - 0.002, CEILING_DOOR
    for side in SIDES:
        x = side * DOORWAY
        points = [(x, front, FLOOR - 0.012), (x, rear, FLOOR - 0.012), (x, rear, top), (x, front, top)]
        solid.add(points, [(0, 1, 2, 3) if side > 0 else (3, 2, 1, 0)], "BARE_METAL")
    solid.add([(-DOORWAY, front, top), (DOORWAY, front, top), (DOORWAY, rear, top), (-DOORWAY, rear, top)],
              [(0, 1, 2, 3)], "BARE_METAL")
    y0, y1 = WALL_Y + 0.004, -3.616
    solid.box((2 * DOORWAY, y0 - y1, 0.018), "BARE_METAL", place((0, (y0 + y1) / 2, FLOOR - 0.006)), 0.002, 1)
    stop(solid)
    solid.thing("COCKPIT_DOOR_OPENING", into)


def build(into):
    """All of it."""
    leaf(into)
    opening(into)
