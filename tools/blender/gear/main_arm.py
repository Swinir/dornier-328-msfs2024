"""The main leg's trailing arm with the axle and both brakes, and the shock strut between arm and casting."""
import math

import numpy as np

from blender.gear.brake import brake
from blender.gear.fold_main import ARM_LENGTH, shock_low
from blender.gear.plates import block, circle, plate, rounded
from blender.gear.sizes import ARM_PARKED, MAIN_AXLE, MAIN_PIVOT, MAIN_SPACING, SHOCK_TOP, at
from blender.gear.solids import Part, frame, oval, unit, vec

X, Y, Z = np.eye(3)
DOWN = math.radians(ARM_PARKED)
ALONG, ABOVE = vec(0, -math.cos(DOWN), -math.sin(DOWN)), vec(0, -math.sin(DOWN), math.cos(DOWN))
SHOCK_LOW = at(MAIN_PIVOT[0], *shock_low(ARM_PARKED))


def on_arm(along, above=0.0, out=0.0):
    return MAIN_PIVOT + ALONG * along + ABOVE * above + X * out


def arm(tag, body):
    part = Part("GEAR_MAIN_ARM" + tag, MAIN_PIVOT, body).use("PAINT_GREY")
    bolts = part.details("BOLTS")
    half, spacing = 0.078, MAIN_SPACING / 2
    part.turn(MAIN_PIVOT - X * half, X, [(0, 0.043), (0.003, 0.046), (0.036, 0.049), (2 * half - 0.036, 0.049),
                                         (2 * half - 0.003, 0.046), (2 * half, 0.043)])
    sizes = ((0.010, 0.070, 0.040, 3.0), (0.050, 0.069, 0.049, 2.8), (0.090, 0.061, 0.053, 2.4),
             (0.135, 0.053, 0.052, 2.1), (0.20, 0.0500, 0.0495, 2.0), (0.38, 0.0460, 0.0460, 2.0),
             (ARM_LENGTH, 0.0440, 0.0445, 2.0), (ARM_LENGTH + 0.028, 0.036, 0.037, 2.0),
             (ARM_LENGTH + 0.044, 0.020, 0.021, 2.0))
    part.loft([oval(on_arm(along), X, ABOVE, a, b, power, 18) for along, a, b, power in sizes])
    part.bar(MAIN_AXLE - X * 0.098, MAIN_AXLE + X * 0.098, 0.0465, bevel=0.005)
    part.use("STEEL").bar(MAIN_AXLE - X * (spacing + 0.064), MAIN_AXLE + X * (spacing + 0.064), 0.0375, bevel=0.003)
    for face in (-1, 1):
        part.use("PAINT_GREY").turn(MAIN_AXLE + X * face * 0.086, X * face,
                                    [(0, 0.050), (0.003, 0.058), (0.013, 0.058), (0.016, 0.055)])
    _shock_lugs(part)
    part.turn(MAIN_AXLE - Z * 0.040, -Z, [(0, 0.026), (0.010, 0.024), (0.018, 0.017), (0.023, 0)], 14)
    part.use("BLACK").turn(on_arm(0.085, -0.0495), -ABOVE, [(-0.004, 0.010), (0.0045, 0.010), (0.005, 0)], 12)
    part.turn(on_arm(0.150), ALONG, [(-0.005, 0.050), (-0.005, 0.0545), (0.005, 0.0545), (0.005, 0.050)], 22,
              closed=True)
    for out in (-0.035, 0.035):
        bolts.use("RED").turn(on_arm(0, -0.014, out) + Y * 0.044, unit(vec(0, 1, -0.35)),
                              [(0, 0.0045), (0.006, 0.004), (0.014, 0.0012)], 6)
    hoses = part.details("HOSES")
    for face in (-1, 1):
        inlet = brake(part, bolts, MAIN_AXLE + X * face * spacing, face)
        _brake_pipe(hoses, face, inlet)
    return part


def _shock_lugs(part):
    outline = rounded([(-0.078, -0.105), (-0.056, -0.046), (-0.030, 0.010), (-0.004, 0.030), (0.026, 0.016),
                       (0.038, -0.040), (0.055, -0.105)], [0.004, 0.06, 0.03, 0.027, 0.027, 0.05, 0.004])
    for face in (-1, 1):
        plate(part, outline, [circle(0, 0, 0.0125)], 0.014, SHOCK_LOW + X * face * 0.0335, ALONG, ABOVE, 0.002)
    part.use("STEEL").bar(SHOCK_LOW - X * 0.046, SHOCK_LOW + X * 0.046, 0.0122)
    part.use("PAINT_GREY")


def _brake_pipe(hoses, face, inlet):
    """From the pivot along the arm: a hose, a steel pipe, and a hose to the brake."""
    hoses.use("BLACK").pipe([on_arm(0.010, -0.030, face * 0.045), on_arm(0.060, -0.060, face * 0.048),
                             on_arm(0.150, -0.058, face * 0.030), on_arm(0.230, -0.046, face * 0.018)], 0.0055)
    hoses.use("STEEL").pipe([on_arm(0.118, 0.050, face * 0.030), on_arm(0.20, 0.050, face * 0.040),
                             on_arm(0.30, 0.042, face * 0.043)], 0.0035)
    hoses.use("BLACK").pipe([on_arm(0.29, 0.043, face * 0.043), on_arm(0.345, 0.060, face * 0.052),
                             inlet + Y * 0.055 + Z * 0.016 - X * face * 0.012, inlet], 0.006)


def shock(tag, body, arm_part):
    """The shock strut: its cylinder on the arm, its chromed piston on the casting. Their pins are their origins."""
    way, long = unit(SHOCK_TOP - SHOCK_LOW), float(np.linalg.norm(SHOCK_TOP - SHOCK_LOW))
    front, _ = frame(way, Y)
    cylinder = Part("GEAR_MAIN_SHOCK_CYLINDER" + tag, SHOCK_LOW, arm_part)
    piston = Part("GEAR_MAIN_SHOCK_PISTON" + tag, SHOCK_TOP, body)
    top = long - 0.135
    cylinder.use("STEEL").washer(SHOCK_LOW, X, 0.013, 0.023, 0.048)
    cylinder.use("PAINT_GREY").turn(SHOCK_LOW, way, [
        (0.018, 0.020), (0.030, 0.026), (0.046, 0.0455), (0.052, 0.0475), (top - 0.085, 0.0475), (top - 0.060, 0.0490),
        (top - 0.046, 0.0580), (top - 0.010, 0.0580), (top, 0.0545), (top, 0.036)], 26)
    for high in (0.075, top - 0.100):
        cylinder.use("STEEL").washer(SHOCK_LOW + way * high, way, 0.046, 0.0505, 0.012, 26)
        block(cylinder, SHOCK_LOW + way * high + front * 0.056, front, way, 0.016, 0.013, 0.012, 0.001)
    cylinder.use("BLACK").bar(SHOCK_LOW + way * 0.060 - front * 0.046, SHOCK_LOW + way * 0.060 - front * 0.088, 0.010)
    cylinder.use("STEEL").bar(SHOCK_LOW + way * 0.075 + X * 0.056, SHOCK_LOW + way * (top - 0.10) + X * 0.056, 0.0042)
    piston.use("CHROME").bar(SHOCK_TOP - way * 0.060, SHOCK_TOP - way * (long - 0.104), 0.0345, 26, 0.002)
    piston.use("STEEL").turn(SHOCK_TOP, -way, [(0.020, 0.020), (0.040, 0.036), (0.050, 0.0385), (0.066, 0.0385),
                                               (0.069, 0.036)])
    piston.washer(SHOCK_TOP, X, 0.0135, 0.0255, 0.050)
    piston.turn(SHOCK_TOP - way * 0.058, front, [(0.030, 0.0140), (0.044, 0.0130), (0.045, 0.0075), (0.054, 0.0075),
                                                 (0.055, 0.0050), (0.066, 0.0045), (0.066, 0)], 12)
    piston.use("YOKE_BLUE").washer(SHOCK_TOP - way * 0.0745, way, 0.0340, 0.0355, 0.010, 20, 0.0005)
    return cylinder, piston
