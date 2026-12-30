"""What holds and lifts a main leg: the folding side stay with its lock links and springs, and the jacks.

The stay is seen from the front on the test rig.
"""
import numpy as np

from blender.gear.plates import block, box, link, plate, rounded
from blender.gear.sizes import (
    LOCK_BRACKET, LOCK_JOINT, LOCK_TAIL, MAIN_PIVOT, STAY_KNEE, STAY_LOW, STAY_TOP, at)
from blender.gear.solids import Part, frame, oval, unit

X, Y, Z = np.eye(3)
SPRING_TOP, SPRING_LOW = MAIN_PIVOT + at(-0.905, 0.101, 0.590), MAIN_PIVOT + at(-0.690, 0.101, 0.492)


def upper(tag):
    """Two long side plates with cross pieces, from the airframe to the knee."""
    part = Part("GEAR_MAIN_STAY_UPPER" + tag, STAY_TOP).use("PAINT_GREY")
    bolts, springs = part.details("BOLTS"), part.details("SPRINGS")
    way, long = unit(STAY_KNEE - STAY_TOP), float(np.linalg.norm(STAY_KNEE - STAY_TOP))
    over = np.cross(way, Y)
    over = over if over[2] > 0 else -over
    for face in (-1, 1):
        link(part, STAY_TOP + Y * face * 0.040, STAY_KNEE + Y * face * 0.040, 0.034, 0.036, 0.060, 0.014, Y, 0.014,
             0.026)
        link(part, STAY_TOP + way * long * 0.46 + Y * face * 0.030, LOCK_BRACKET + Y * face * 0.030, 0.028, 0.0145,
             0.026, 0.008, Y)
    for share in (0.17, 0.42):
        block(part, STAY_TOP + way * long * share - over * 0.006, way, over, 0.040, 0.034, 0.070, 0.003)
    windows = [rounded(box(left, -0.022, left + 0.085, 0.022), 0.015) for left in (0.125, 0.235)]
    plate(part, box(0.10, -0.036, 0.35, 0.036), windows, 0.005, STAY_TOP + over * 0.026, way, Y)
    link(part, STAY_TOP + way * 0.02, SPRING_TOP, 0.024, 0.012, 0.022, 0.070, Y)
    part.use("STEEL").bar(STAY_TOP - Y * 0.064, STAY_TOP + Y * 0.064, 0.0138)
    part.bar(STAY_KNEE - Y * 0.054, STAY_KNEE + Y * 0.054, 0.0138)
    for face in (-1, 1):
        part.use("PAINT_GREY").turn(STAY_TOP + Y * face * 0.046, Y * face,
                                    [(0, 0.024), (0.014, 0.024), (0.018, 0.0215)])
        part.use("STEEL").turn(STAY_KNEE + Y * face * 0.046, Y * face, [(0, 0.0225), (0.005, 0.0225), (0.006, 0.0205)])
        bolts.use("RED")
        plate(bolts, box(-0.021, -0.010, 0.021, 0.010), [], 0.0012, STAY_TOP + way * long * 0.62 + Y * face * 0.0475,
              way, over, 0.0003)
        springs.use("STEEL").spring(SPRING_TOP + Y * face * 0.062, SPRING_LOW + Y * face * 0.062, 0.0105, 0.0019, 14)
        bolts.use("STEEL").bar(SPRING_TOP + Y * face * 0.030, SPRING_TOP + Y * face * 0.070, 0.0065)
        bolts.bar(SPRING_LOW + Y * face * 0.024, SPRING_LOW + Y * face * 0.070, 0.006)
    return part


def lower(tag, body):
    """A round bar with a ring on the leg's pin, a cross joint and a fork at the knee, and a tail for the lock."""
    part = Part("GEAR_MAIN_STAY_LOWER" + tag, STAY_LOW, body).use("PAINT_GREY")
    way, long = unit(STAY_KNEE - STAY_LOW), float(np.linalg.norm(STAY_KNEE - STAY_LOW))
    over = np.cross(Y, way)
    part.washer(STAY_LOW + Y * 0.004, Y, 0.0275, 0.0465, 0.038)
    part.use("CADMIUM").washer(STAY_LOW + Y * 0.0045, Y, 0.0258, 0.0290, 0.040)
    sizes = ((0.034, 0.034, 0.017, 4), (0.060, 0.027, 0.017, 3), (0.095, 0.0190, 0.0170, 2),
             (long - 0.170, 0.0205, 0.0195, 2), (long - 0.125, 0.0235, 0.0225, 2), (long - 0.105, 0.031, 0.028, 4),
             (long - 0.060, 0.031, 0.028, 4), (long - 0.052, 0.027, 0.024, 4))
    part.use("PAINT_GREY").loft([oval(STAY_LOW + way * along, over, Y, a, b, power, 14) for along, a, b,
                                 power in sizes])
    joint = STAY_LOW + way * (long - 0.083)
    part.use("STEEL").bar(joint - over * 0.040, joint + over * 0.040, 0.0125)
    for face in (-1, 1):
        fork = STAY_LOW + way * (long - 0.100) + Y * face * 0.0245
        link(part.use("PAINT_GREY"), fork, STAY_KNEE + Y * face * 0.0245, 0.026, 0.032, 0.044, 0.011, Y, 0.0142)
        link(part, STAY_KNEE + Y * face * 0.0245, LOCK_TAIL + Y * face * 0.0245, 0.032, 0.013, 0.024, 0.011, Y)
    part.use("STEEL").bar(LOCK_TAIL - Y * 0.031, LOCK_TAIL + Y * 0.031, 0.0064)
    return part


def locks(tag, upper_part, lower_part):
    """The two small links that keep the stay straight. Each has its origin on its pin on the stay."""
    first = Part("GEAR_MAIN_LOCK_UPPER" + tag, LOCK_BRACKET, upper_part, detail=1).use("PAINT_GREY")
    second = Part("GEAR_MAIN_LOCK_LOWER" + tag, LOCK_TAIL, lower_part, detail=1).use("PAINT_GREY")
    for face in (-1, 1):
        link(first, LOCK_BRACKET + Y * face * 0.019, LOCK_JOINT + Y * face * 0.019, 0.0145, 0.0145, 0.021, 0.008, Y)
        link(second, LOCK_TAIL + Y * face * 0.010, LOCK_JOINT + Y * face * 0.010, 0.0125, 0.014, 0.017, 0.008, Y)
    first.use("STEEL").bar(LOCK_BRACKET - Y * 0.042, LOCK_BRACKET + Y * 0.042, 0.0057)
    first.bar(LOCK_JOINT - Y * 0.029, LOCK_JOINT + Y * 0.029, 0.0057)
    return first, second


def jack(name, tag, body, low, top, reach, size=1.0, pipes=True):
    """A hydraulic jack between a pin on the casting and one on the airframe; its rod and its cylinder may each be
    `reach` long. The two pins can be apart along the aircraft, so a pivot on each turns with the leg and the piece on
    it is tilted."""
    way, long = unit(top - low), float(np.linalg.norm(top - low))
    side, _ = frame(way, Z)
    across = np.cross(way, side)
    rod = Part("GEAR_MAIN_%s_ROD%s" % (name, tag), low, body)
    cylinder = Part("GEAR_MAIN_%s_CYLINDER%s" % (name, tag), top)
    rod.use("STEEL").washer(low, across, 0.0092 * size, 0.018 * size, 0.020 * size)
    rod.turn(low, way, [(0.014, 0.011 * size), (0.042, 0.015 * size), (0.058, 0.017 * size), (0.060, 0.014 * size)], 12)
    rod.use("CHROME").bar(low + way * 0.055, low + way * (reach - 0.02), 0.0125 * size)
    start = long - reach + 0.06
    cylinder.use("PAINT_GREY").turn(low, way, [
        (start - 0.012, 0.013 * size), (start - 0.012, 0.023 * size), (start - 0.008, 0.026 * size),
        (start + 0.022, 0.029 * size), (start + 0.026, 0.0265 * size), (long - 0.055, 0.0265 * size),
        (long - 0.051, 0.029 * size), (long - 0.028, 0.029 * size), (long - 0.010, 0.014 * size)], 18)
    cylinder.use("STEEL").washer(top, across, 0.0092 * size, 0.019 * size, 0.022 * size)
    if pipes:
        line = ((long - 0.040, 0.024), (long - 0.060, 0.056), (start + 0.05, 0.052), (start + 0.008, 0.024))
        cylinder.details("PIPES").use("STEEL").pipe([low + way * along + side * out for along, out in line], 0.0032)
    return rod, cylinder
