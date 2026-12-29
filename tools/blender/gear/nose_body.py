"""The nose leg's fixed part: cylinder, steering housing with its rack across, and the side frames up to the trunnions.

Shapes from the front and rear pictures of the leg on its test rig; what the block and motor behind it do is a guess.
"""
import math

import numpy as np

from blender.gear.fold_nose import AHEAD, UPWARDS, place
from blender.gear.plates import block, circle, link, plate, rounded
from blender.gear.sizes import (
    DRAG_LOW, DRAG_LUG, NOSE_JACK_SIDE, NOSE_LEVER, NOSE_TRUNNION, NOSE_TRUNNION_HALF, STEER, at)
from blender.gear.solids import FULL, Part, oval, unit

X = np.array([1.0, 0.0, 0.0])
FORE, UP = at(0, *AHEAD), at(0, *UPWARDS)
HIGH = NOSE_TRUNNION[1]
SPRING_LUG = (0.030, 0.690)         # for the springs of the downlock strut, on both sides of the cylinder
RACK, RACK_BACK = STEER["along"], STEER["ahead"]


def leg(outboard, ahead, along):
    """A place on the parked nose leg."""
    return at(outboard, *place((ahead, along)))


def body():
    part = Part("GEAR_NOSE_BODY", leg(0, *NOSE_TRUNNION)).use("PAINT_GREY")
    bolts = part.details("BOLTS")
    _cylinder(part)
    _steering(part, bolts)
    for face in (-1, 1):
        _side_frame(part, bolts, face)
    _behind(part, bolts)
    _lugs(part)
    _pipes(part.details("PIPES"))
    return part


def _cylinder(part):
    part.turn(leg(0, 0, 0), UP, [
        (RACK - 0.098, 0.0560), (RACK - 0.098, 0.0640), (RACK - 0.094, 0.0660), (RACK - 0.060, 0.0660),
        (RACK - 0.050, 0.0690), (RACK + 0.050, 0.0690), (RACK + 0.062, 0.0650), (RACK + 0.10, 0.0600),
        (HIGH - 0.05, 0.0580), (HIGH + 0.085, 0.0580), (HIGH + 0.090, 0.0620), (HIGH + 0.104, 0.0620),
        (HIGH + 0.108, 0.0600), (HIGH + 0.108, 0.020)], 28)
    part.use("STEEL").turn(leg(0, 0, HIGH + 0.106), UP, [
        (0, 0.024), (0.010, 0.024), (0.012, 0.018), (0.026, 0.018), (0.028, 0.011), (0.046, 0.011), (0.048, 0.007),
        (0.062, 0.007), (0.063, 0)], 14)
    clamp = leg(0, 0, RACK - 0.098)
    part.turn(clamp, UP, [(-0.012, 0.0600), (-0.012, 0.0705), (-0.009, 0.0730), (0.009, 0.0730), (0.012, 0.0705),
                          (0.012, 0.0600)], 24, closed=True)
    block(part, leg(0.026, 0.0730, RACK - 0.098), X, UP, 0.044, 0.015, 0.016)
    part.use("BLACK").washer(leg(0, 0, RACK - 0.1135), UP, 0.055, 0.0745, 0.004, 24, 0.001)


def _steering(part, bolts):
    """The housing and the two cylinders of the rack that stand out to both sides."""
    part.use("PAINT_GREY").loft([
        oval(leg(0, RACK_BACK * 0.75, RACK + along), X, FORE, a, b, 3.2, 20)
        for along, a, b in ((-0.062, 0.062, 0.040), (-0.050, 0.082, 0.060), (0, 0.090, 0.066), (0.050, 0.082, 0.060),
                            (0.066, 0.060, 0.040))])
    long = STEER["half"] - 0.094
    for face in (-1, 1):
        part.use("PAINT_GREY").turn(leg(face * 0.070, RACK_BACK, RACK), X * face,
                                    [(0, 0.050), (0.022, 0.050), (0.026, 0.047)])
        part.use("STEEL").turn(leg(face * 0.094, RACK_BACK, RACK), X * face, [
            (0, 0.0470), (0.012, 0.0470), (0.014, 0.0450), (0.014, 0.0350), (0.150, 0.0345), (0.152, 0.0375),
            (0.176, 0.0375), (0.180, 0.0350), (long, 0.0340), (long, 0)], 18)
        for i in range(8):
            turn = FULL * i / 8
            bolts.use("STEEL").bolt(leg(face * 0.1075, RACK_BACK + 0.0415 * math.cos(turn),
                                        RACK + 0.0415 * math.sin(turn)),
                                    X * face, 0.0040, stud=0.004)
        end = face * (STEER["half"] - 0.022)
        block(part, leg(end, RACK_BACK, RACK + 0.040), X, FORE, 0.032, 0.026, 0.014)
        part.bar(leg(end, RACK_BACK, RACK + 0.045), leg(end, RACK_BACK, RACK + 0.058), 0.0065, 6)
    part.use("BLACK").loft([oval(leg(0, ahead, RACK - 0.030), X, UP, a, b, 6, 20) for ahead, a, b in (
        (RACK_BACK - 0.035, 0.098, 0.064), (RACK_BACK - 0.085, 0.098, 0.064), (RACK_BACK - 0.092, 0.094, 0.060))])
    for x in (-0.085, -0.030, 0.030, 0.085):
        bolts.bolt(leg(x, RACK_BACK - 0.0925, RACK + 0.016), -FORE, 0.0038)


def _side_frame(part, bolts, face):
    """One arm out to a trunnion, the web between it and the cylinder, and the web's curved ribs."""
    back, wide = NOSE_TRUNNION[0], NOSE_TRUNNION_HALF
    part.use("PAINT_GREY").bar(leg(face * 0.02, back, HIGH), leg(face * (wide - 0.06), back, HIGH), 0.0270, bevel=0.004)
    part.turn(leg(face * (wide - 0.095), back, HIGH), X * face,
              [(0, 0.044), (0.006, 0.050), (0.088, 0.050), (0.092, 0.047), (0.095, 0.047)])
    part.use("STEEL").turn(leg(face * (wide - 0.004), back, HIGH), X * face, [
        (0, 0.044), (0.005, 0.044), (0.005, 0.031), (0.046, 0.031), (0.050, 0.028), (0.050, 0.016), (0.030, 0.015),
        (0.030, 0)])
    rows = [(wide - 0.050, HIGH - 0.030, 0.024, 0.046), (wide - 0.066, HIGH - 0.085, 0.022, 0.044),
            (0.240, HIGH - 0.165, 0.020, 0.042), (0.165, HIGH - 0.240, 0.020, 0.042),
            (0.105, HIGH - 0.300, 0.021, 0.044), (0.060, HIGH - 0.335, 0.022, 0.046)]
    rings = []
    for i, (x, along, thick, deep) in enumerate(rows):
        before, after = rows[max(i - 1, 0)], rows[min(i + 1, len(rows) - 1)]
        way = unit(X * face * (after[0] - before[0]) + UP * (after[1] - before[1]))
        rings.append(oval(leg(face * x, back * 0.6, along), np.cross(FORE, way), FORE, thick, deep, 6, 12))
    part.use("PAINT_GREY").loft(rings)
    web = [(0.045, HIGH - 0.010), (wide - 0.060, HIGH - 0.010), (wide - 0.078, HIGH - 0.085), (0.225, HIGH - 0.165),
           (0.150, HIGH - 0.245), (0.095, HIGH - 0.305), (0.045, HIGH - 0.335)]
    plate(part, web, [], 0.010, leg(0, back * 0.6, 0), X * face, UP, 0.001)
    for start, bend, stop in (((0.062, 0.060), (0.150, 0.150), (0.225, 0.085)),
                              ((0.062, 0.215), (0.120, 0.150), (0.190, 0.205))):
        line = [(1 - t) ** 2 * np.array(start) + 2 * t * (1 - t) * np.array(bend) + t * t * np.array(stop)
                for t in np.linspace(0, 1, 5)]
        for off in (0.0133, -0.0133):
            part.loft([oval(leg(face * x, back * 0.6 + off, HIGH - down), UP, FORE, 0.0045, 0.010, 6, 6)
                       for x, down in line])
    for x, down in ((0.10, 0.13), (0.13, 0.13), (0.15, 0.16)):
        bolts.use("STEEL").bolt(leg(face * x, back * 0.6 + 0.005, HIGH - down), FORE, 0.0045, 0.003)


def _behind(part, bolts):
    """A valve block and a motor behind the leg, above the rack."""
    block(part.use("PAINT_GREY"), leg(0, -0.080, HIGH - 0.150), X, UP, 0.085, 0.110, 0.060, 0.004)
    part.use("BLACK").turn(leg(0, -0.095, HIGH - 0.215), -UP * 0.25 - FORE * 0.97, [
        (0, 0), (0, 0.036), (0.004, 0.039), (0.055, 0.039), (0.060, 0.034), (0.078, 0.034), (0.080, 0.031), (0.080, 0)])
    for x in (-0.030, 0.030):
        for along in (-0.040, 0.040):
            bolts.use("CADMIUM").bolt(leg(x, -0.1105, HIGH - 0.150 + along), -FORE, 0.0060)


def _lugs(part):
    """The jack's lever on the trunnion, the ears for the drag stay and those for its lock links."""
    for face in (-1, 1):
        link(part.use("PAINT_GREY"), leg(NOSE_JACK_SIDE + face * 0.021, *NOSE_TRUNNION),
             leg(NOSE_JACK_SIDE + face * 0.021, *NOSE_LEVER),
             0.042, 0.021, 0.036, 0.012, X, 0.0095)
        ear = rounded([(-0.028, 0.010), (-0.004, 0.030), (0.026, 0.014), (0.020, -0.030), (-0.055, -0.075),
                       (-0.060, 0.055)], [0.02, 0.028, 0.026, 0.03, 0.01, 0.01])
        low = leg(0, *DRAG_LOW)
        plate(part, ear, [circle(0, 0, 0.0125)], 0.014, low + X * face * 0.0275, FORE, UP)
        part.use("STEEL").turn(low + X * face * 0.040, X * face,
                               [(0, 0.0165), (0.030, 0.0165), (0.032, 0.0145), (0.032, 0.0122)])
        part.bar(leg(face * 0.050, *SPRING_LUG), leg(face * 0.084, *SPRING_LUG), 0.0065)
    link(part.use("PAINT_GREY"), leg(0, 0.030, DRAG_LUG[1]), leg(0, *DRAG_LUG), 0.024, 0.016, 0.026, 0.020, X)
    part.use("STEEL").bar(leg(NOSE_JACK_SIDE - 0.030, *NOSE_LEVER), leg(NOSE_JACK_SIDE + 0.030, *NOSE_LEVER), 0.0092)
    part.bar(leg(-0.092, *DRAG_LOW), leg(0.092, *DRAG_LOW), 0.0122)
    part.bar(leg(-0.026, *DRAG_LUG), leg(0.026, *DRAG_LUG), 0.0060)


def _pipes(part):
    """From both ends of the rack up along the leg."""
    end = STEER["half"]
    for face in (-1, 1):
        part.use("STEEL").pipe([
            leg(face * (end - 0.022), RACK_BACK, RACK + 0.056),
            leg(face * (end - 0.050), RACK_BACK - 0.010, RACK + 0.095),
            leg(face * 0.120, RACK_BACK - 0.020, RACK + 0.110), leg(face * 0.068, RACK_BACK, RACK + 0.160),
            leg(face * 0.066, -0.01, HIGH - 0.06)], 0.0036)
