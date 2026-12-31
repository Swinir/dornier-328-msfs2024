"""The arm rests of the pilots' seats: a long board with a padded box of pale vinyl on it, on a round hinge.

Photos fl_22788258265 and 035 show one folded up beside the back: a box with a nearly square section, piped along its
edges where the vinyl is sewn and worn, and a press stud in its flat end. In photo 032 they are down. Sizes are
estimates."""
import math

import numpy as np

from blender import kit
from blender.cockpit import sewing, smooth, soft
from blender.cockpit.cushions import LEAN, from_back, panels
from blender.cockpit.names import LINING
from blender.cockpit.shapes import Solid, place

HALF, LONG, REAR = 0.0250, 0.408, 0.034     # half its width, and where it ends and begins, from the hinge
TOP, UNDER = 0.028, (-0.021, -0.014)        # the top of the pad; its underside at the hinge and in front
ROUND = 0.007
VINYL, SEAM = "TRIM_LIGHT", "LEATHER"


def under(y):
    return float(np.interp(y, (REAR, LONG), UNDER))


def pad():
    """The box of vinyl: a pill with a pad that swells between its seams, and wrinkles where the vinyl is pulled round
    the front end."""
    middle, tall = (REAR + LONG) / 2, TOP - UNDER[0]
    slope = (UNDER[1] - UNDER[0]) / (LONG - REAR)

    def far(p):
        level = p.copy()
        share = (TOP - p[:, 2]) / tall
        level[:, 2] -= share * slope * (p[:, 1] - REAR)      # the underside rises towards the front
        return soft.pill((2 * HALF, LONG - REAR, tall), (0, middle, TOP - tall / 2), ROUND)(level)

    def push(p):
        x, y, z = p.T
        flat = np.clip(1 - (x / (HALF - 0.004)) ** 4, 0, 1)      # nothing at the seams, whose piping would sink in
        long = np.clip(np.minimum(y - REAR, LONG - y) / 0.030, 0, 1)
        swell = 0.0024 * flat * long * (z > TOP - 0.012)
        side = 0.0012 * long * np.clip(1 - ((z - 0.004) / 0.018) ** 2, 0, 1) * (np.abs(x) > HALF - 0.006)
        near = np.exp(-((LONG - y) / 0.030) ** 2)
        folds = 0.0007 * near * np.sin(420 * x + 5 * np.sin(90 * y)) * (z > 0.0)
        waves = 0.0005 * np.sin(47 * y + 1.3) * np.sin(95 * x + 21 * y)
        return swell + side + folds + waves
    return far, soft.bump(far, push)


def seam_line(z_of):
    """Along one side, round the front end and back along the other, on the middle of the pad's rounded edge."""
    sunk, turned = ROUND * (1 - math.sqrt(0.5)), ROUND * math.sqrt(0.5)
    side, end = HALF - sunk, LONG - sunk - turned
    line = [(-side, REAR + 0.004), (-side, end)]
    line += [(-side + turned * (1 - math.cos(turn)), end + turned * math.sin(turn))
             for turn in (math.pi / 12 * i for i in range(1, 7))]
    line += [(-x, y) for x, y in line[::-1]]
    return sewing.even([(x, y, z_of(y)) for x, y in line], 0.0040)


def cover(solid):
    """The pad with its piping: one seam round the top, where the pilot's arm wears it, and one above the board."""
    shapes = pad()
    points, faces = soft.skin(shapes[0], (-0.034, REAR - 0.010, -0.034), (0.034, LONG + 0.010, 0.040), 0.0056, shapes[1])
    solid.add(points, faces, VINYL, normals=soft.facing(shapes[1], points, 0.0012))
    tree = sewing.tree_of(points, faces)
    sunk = ROUND * (1 - math.sqrt(0.5)) - 0.0003
    for line in (seam_line(lambda y: TOP - sunk), seam_line(lambda y: under(y) + sunk)):
        solid.tube(line.tolist(), [0.0016] * len(line), SEAM, sides=8)
    sewing.stitches(solid, tree, seam_line(lambda y: TOP), -0.0060, material=SEAM)
    whole = np.array(faces)
    return panels(points, whole, np.zeros(len(whole), bool))


def hinge(solid, side):
    """The round hinge on the seat's back with its bolt, the board under the pad and the stud in the flat end."""
    turn = place(y=90 * side)
    solid.lathe([(0, -0.024), (0.029, -0.024), (0.0315, -0.0215), (0.0315, 0.0175), (0.0295, 0.0195), (0.0250, 0.0195),
                 (0.0240, 0.0185), (0.0130, 0.0185), (0.0120, 0.0205), (0.0080, 0.0215), (0, 0.0215)], LINING, turn, 40)
    solid.box((0.0020, 0.0130, 0.0016), SEAM, turn @ place((0, 0, 0.0213), z=35), 0, 1)
    solid.box((0.040, LONG - REAR - 0.022, 0.0060), LINING,
              place((0, (LONG + REAR) / 2 - 0.004, (UNDER[0] + UNDER[1]) / 2 - 0.0022), x=1.07), 0.0015, 2)
    solid.box((0.034, 0.030, 0.030), LINING, place((0, 0.028, -0.004)), 0.004, 2)
    end = place((0, LONG - 0.0004, (TOP + UNDER[1]) / 2 + 0.002), x=-90)
    solid.lathe([(0.0082, 0.0004), (0.0078, 0.0018), (0.0060, 0.0022), (0.0056, 0.0012)], SEAM, end, 20)
    solid.lathe([(0.0056, 0.0012), (0.0050, 0.0026), (0.0030, 0.0032), (0, 0.0033)], LINING, end, 20, soft=True)


def build(name, side, into, seat):
    """One arm rest. It rests folded up behind the edge of the back, as in photos 033 to 035, and comes down with its
    clip."""
    solid = Solid()
    pieces = cover(solid)
    hinge(solid, side)
    lean = math.degrees(LEAN)
    up = place(x=90 + lean)
    solid.points = [up @ point for point in solid.points]
    solid.facing = {i: up.to_3x3() @ way for i, way in solid.facing.items()}
    half = "LEFT" if side < 0 else "RIGHT"
    made = solid.thing("%s_ARM_%s" % (name, half), into, seat, from_back(side * 0.271, -0.135, 0.170))
    smooth.unfold(made, pieces)
    kit.moves(made, "CTL_ARM_REST_%s_%s" % (name[-1], half), [(0, {}), (100, {"turn": ((1, 0, 0), -88 - lean)})])
