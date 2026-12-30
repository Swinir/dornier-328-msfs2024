"""The brake of a main wheel: a pack of discs inside the rim and the housing with its pistons beside the arm.

The look is from pictures of the leg on its test rig; the numbers of discs and pistons are estimates.
"""
import math

from blender.gear.plates import block
from blender.gear.rim import spoke
from blender.gear.solids import FULL, vec

PISTONS = 5


def brake(part, bolts, middle, face):
    """Adds the brake of one wheel to the arm, which holds it. Returns where its hose goes in."""
    axis, profile = vec(face, 0, 0), []
    for i in range(5):                       # three discs that stand still, two that turn with the wheel
        start, radius = -0.058 + 0.0147 * i, 0.1055 if i % 2 else 0.0985
        profile += [(start, radius), (start + 0.0140, radius)]
    part.use("STEEL").turn(middle, axis, profile + [(0.0148, 0.062), (-0.058, 0.062)], 24, closed=True)
    part.use("CADMIUM").turn(middle, axis, [(-0.079, 0.036), (-0.079, 0.083), (-0.064, 0.088), (-0.0615, 0.0865),
                                            (-0.0615, 0.036)], 28, closed=True)
    for i in range(PISTONS):
        place = spoke(middle, 0.0665, FULL * i / PISTONS + 0.35)
        part.turn(place, axis, [(-0.0985, 0.0150), (-0.0970, 0.0172), (-0.070, 0.0190)], 12)
        bolts.use("STEEL").bolt(place - axis * 0.0985, -axis, 0.0066)
        between = spoke(middle, 0.0790, FULL * (i + 0.5) / PISTONS + 0.35)
        bolts.bolt(between - axis * 0.0785, -axis, 0.0048, stud=0.005)
    turn = 0.75
    inlet = spoke(middle, 0.076, turn) - axis * 0.091
    block(part.use("CADMIUM"), inlet, vec(0, math.cos(turn), -math.sin(turn)), vec(0, math.sin(turn), math.cos(turn)),
          0.034, 0.022, 0.020)
    bolts.use("STEEL").bar(inlet - axis * 0.009, inlet - axis * 0.021, 0.0055, 6)
    return inlet - axis * 0.018
