"""What steers and slides on the nose leg: the collar, the piston with the axle and tow fitting, and the torque links.

The links' knee was seen behind the tyre in photos 005 and 013; the tow fitting's shape is from the test rig's pictures.
"""
import numpy as np

from blender.gear.fold_nose import torque_knee
from blender.gear.nose_body import FORE, RACK, UP, X, leg
from blender.gear.plates import circle, plate, rounded
from blender.gear.sizes import NOSE_SPACING, TORQUE_LOW, TORQUE_TOP, at
from blender.gear.solids import Part, oval, unit

ROD = 0.0355        # radius of the piston, from the rear picture on the test rig


def collar(body):
    part = Part("GEAR_NOSE_COLLAR", leg(0, 0, RACK - 0.115), body).use("PAINT_GREY")
    part.turn(leg(0, 0, 0), UP, [
        (RACK - 0.114, 0.040), (RACK - 0.114, 0.0570), (RACK - 0.118, 0.0585), (RACK - 0.135, 0.0560),
        (RACK - 0.150, 0.0520), (RACK - 0.172, 0.0510), (RACK - 0.176, 0.0485), (RACK - 0.176, 0.0390)], 28,
        closed=True)
    ear = rounded([(-0.018, -0.010), (-0.006, 0.018), (0.024, 0.022), (0.075, 0.024), (0.075, -0.024), (0.020, -0.022)],
                  [0.016, 0.016, 0.02, 0.004, 0.004, 0.02])
    clevis = rounded([(-0.030, -0.014), (0.012, -0.013), (0.014, 0.012), (-0.030, 0.016)], [0.002, 0.012, 0.012, 0.002])
    front = TORQUE_TOP[1] + 0.005
    for face in (-1, 1):
        plate(part, ear, [circle(0, 0, 0.0085)], 0.013, leg(face * 0.0285, *TORQUE_TOP), FORE, UP)
        plate(part, clevis, [circle(0, 0, 0.0062, 8)], 0.010, leg(face * 0.026, 0.068, front), FORE, UP)
    part.use("STEEL").bar(leg(-0.040, 0.068, front), leg(0.046, 0.068, front), 0.0060)
    _hoses(part.details("HOSES"))
    return part


def _hoses(part):
    high = TORQUE_TOP[1]
    part.use("CADMIUM").pipe([leg(0.040, 0.020, high + 0.030), leg(0.066, 0.010, high), leg(0.070, 0, high - 0.040),
                              leg(0.060, -0.006, high - 0.060)], 0.0055)
    part.use("BLACK").pipe([leg(-0.044, -0.010, high + 0.020), leg(-0.060, -0.030, high - 0.020),
                            leg(-0.062, -0.030, high - 0.050)], 0.0045)


def piston(collar_part):
    part = Part("GEAR_NOSE_PISTON", leg(0, 0, 0), collar_part)
    bolts = part.details("BOLTS")
    part.use("CHROME").bar(leg(0, 0, 0.050), leg(0, 0, RACK + 0.10), ROD, 28, 0.002)
    part.use("PAINT_GREY").turn(leg(0, 0, 0), UP, [
        (-0.034, 0.010), (-0.032, 0.026), (-0.022, 0.038), (0.020, 0.0460), (0.070, 0.0455), (0.090, 0.0435),
        (0.112, 0.0435), (0.116, 0.0415), (0.116, ROD - 0.001)], 28)
    part.bar(leg(-0.098, 0, 0), leg(0.098, 0, 0), 0.0300, bevel=0.003)
    half = NOSE_SPACING / 2 + 0.040
    part.use("STEEL").bar(leg(-half, 0, 0), leg(half, 0, 0), 0.0235, bevel=0.002)
    lug = rounded([(-0.016, -0.010), (-0.006, 0.016), (0.020, 0.018), (0.050, 0.026), (0.050, -0.030), (0.016, -0.020)],
                  [0.014, 0.014, 0.016, 0.003, 0.003, 0.016])
    for face in (-1, 1):
        part.use("PAINT_GREY").turn(leg(face * 0.094, 0, 0), X * face,
                                    [(0, 0.034), (0.003, 0.037), (0.010, 0.037), (0.013, 0.034), (0.013, 0.024)])
        plate(part, lug, [circle(0, 0, 0.0078)], 0.012, leg(face * 0.0400, *TORQUE_LOW), FORE, UP)
    _tow_fitting(part, bolts)
    return part


def _tow_fitting(part, bolts):
    """The sloping plate at the front, for the tow bar, with its shear bolt."""
    down, out = unit(FORE * 0.62 - UP * 0.78), unit(FORE * 0.78 + UP * 0.62)
    middle = leg(0, 0.062, -0.010)
    outline = rounded([(-0.052, 0.030), (0.052, 0.030), (0.050, 0.012), (0.016, -0.060), (-0.016, -0.060),
                       (-0.050, 0.012)],
                      [0.006, 0.006, 0.012, 0.015, 0.015, 0.012])
    plate(part.use("PAINT_GREY"), outline, [circle(0, -0.043, 0.0075)], 0.012, middle, X, -down)
    side = [(-0.012, 0.030), (0.026, 0.030), (0.034, -0.010), (0.010, -0.030), (-0.014, -0.030)]
    for face in (-1, 1):
        plate(part, side, [circle(0.014, 0.010, 0.0062, 8)], 0.009, leg(face * 0.033, 0.046, 0.040), FORE, UP)
    part.use("STEEL").bar(leg(-0.045, 0.060, 0.050), leg(0.045, 0.060, 0.050), 0.0060)
    eye = rounded([(-0.016, 0.030), (0.016, 0.030), (0.018, -0.034), (0.010, -0.045), (-0.010, -0.045),
                   (-0.018, -0.034)], 0.006)
    plate(part, eye, [circle(0, 0.014, 0.0070, 8), circle(0, -0.030, 0.0100)], 0.014,
          middle + down * 0.068 - out * 0.013, X, -down)
    for x in (-0.024, 0, 0.024):
        bolts.use("STEEL").bolt(middle + X * x + out * 0.0062, out, 0.0068, 0.0045)
    bolts.bolt(middle + down * 0.043 + out * 0.006, out, 0.0092, 0.006)


def torque_links(collar_part, piston_part):
    knee = at(0, *torque_knee())
    top, low = leg(0, *TORQUE_TOP), leg(0, *TORQUE_LOW)
    upper = Part("GEAR_NOSE_TORQUE_UPPER", top, collar_part)
    lower = Part("GEAR_NOSE_TORQUE_LOWER", low, piston_part)
    _torque_link(upper, top, knee, (0.050, 0.0310), (0.0355, 0.0170), True)
    _torque_link(lower, low, knee, (0.0330, 0.0185), (0.0170, 0.0005), False)
    for part, pin, half in ((upper, top, 0.060), (upper, knee, 0.043), (lower, low, 0.058)):
        part.use("STEEL").bar(pin - X * half, pin + X * half, 0.0078, 10)
        for face in (-1, 1):
            part.bolt(pin + X * face * (half - 0.003), X * face, 0.0105, 0.006)
    return upper, lower


def _torque_link(part, start, stop, wide, eyes, hole):
    """A link that narrows towards the knee, with an opening if `hole`, thicker rims and an eye at each corner."""
    way, long = unit(stop - start), float(np.linalg.norm(stop - start))
    out, (broad, narrow) = np.cross(X, way), wide
    outline = [(-broad, 0.012), (broad, 0.012), (narrow, long - 0.020), (-narrow, long - 0.020)]
    opening = [(-broad * 0.52, long * 0.28), (broad * 0.52, long * 0.28), (narrow * 0.42, long * 0.72),
               (-narrow * 0.42, long * 0.72)]
    plate(part.use("PAINT_GREY"), outline, [rounded(opening, 0.008)] if hole else [], 0.013, start, X, way)
    for face in (-1, 1):
        first = start + X * face * (broad - 0.006) + way * 0.010
        last = start + way * (long - 0.020) + X * face * (narrow - 0.006)
        part.loft([oval(first + (last - first) * share, X, out, 0.0068, high, 5, 12)
                   for share, high in ((0, 0.0150), (0.6, 0.0130), (1, 0.0115))])
        for pin, off, radius in ((start, eyes[0], 0.0170), (stop, eyes[1], 0.0140)):
            part.washer(pin + X * face * (off + 0.008), X, 0.0078, radius, 0.016, 14)
