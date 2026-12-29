"""The folding drag stay in front of the nose leg, its downlock links and springs, and the jack that lifts the leg.

The stay is a big V from two pins on the airframe down to a knee, and a single link from there to the leg. The jack
hangs on the V close below its top and pulls on a lever over the trunnion, so all of it folds up with the leg.
"""
import numpy as np

from blender.gear.fold import far
from blender.gear.fold_nose import knee, lock_joint, place
from blender.gear.nose_body import SPRING_LUG, UP, X, leg
from blender.gear.plates import link
from blender.gear.sizes import DRAG_LOW, DRAG_LUG, DRAG_TOP, DRAG_TOP_HALF, NOSE_JACK_SIDE, NOSE_JACK_TOP, NOSE_LEVER
from blender.gear.solids import Part, oval, unit

JACK_LONG, JACK_ROD = 0.365, 0.385         # of the jack's cylinder and rod: from pin to pin it is 0.44, leg up 0.63


def stay(body):
    """Lower and upper half: the lower one hangs on the leg, the upper one on the airframe."""
    low, bend, top = leg(0, *DRAG_LOW), leg(0, *knee()), leg(0, *DRAG_TOP)
    way = unit(bend - top)
    over = np.cross(X, way)
    lower = Part("GEAR_NOSE_STAY_LOWER", low, body).use("PAINT_GREY")
    link(lower, low, bend, 0.0225, 0.0255, 0.036, 0.038, X, 0.0124)
    upper = Part("GEAR_NOSE_STAY_UPPER", top).use("PAINT_GREY")
    details = upper.details("BOLTS")
    for face in (-1, 1):
        start, stop = top + X * face * (DRAG_TOP_HALF - 0.045), bend + X * face * 0.044 - way * 0.030
        across = unit(np.cross(over, unit(stop - start)))
        upper.use("PAINT_GREY").loft([
            oval(start + (stop - start) * share, across, over, a, b, 5, 14)
            for share, a, b in ((0, 0.040, 0.026), (0.10, 0.034, 0.024), (0.30, 0.029, 0.022), (0.60, 0.028, 0.021),
                                (0.88, 0.030, 0.021), (1, 0.020, 0.022))])
        upper.turn(top + X * face * (DRAG_TOP_HALF - 0.100), X * face,
                   [(0, 0.030), (0.006, 0.036), (0.110, 0.036), (0.114, 0.033), (0.114, 0.018)])
        link(upper, bend - way * 0.060 + X * face * 0.044, bend + X * face * 0.044, 0.030, 0.0265, 0.046, 0.020, X)
        upper.use("STEEL").bar(top + X * face * (DRAG_TOP_HALF - 0.02), top + X * face * (DRAG_TOP_HALF + 0.045),
                               0.0175)
        details.use("STEEL").bolt(bend + X * face * 0.063, X * face, 0.0165, 0.008)
        details.use("RED").turn(bend + X * face * 0.044 + over * 0.026, over,
                                [(0, 0.0045), (0.005, 0.0045), (0.006, 0.003), (0.012, 0.002)], 6)
    wide = DRAG_TOP_HALF - 0.09
    upper.use("PAINT_GREY").loft([oval(top + X * x, way, over, a, 0.022, 4, 14) for x, a in (
        (-wide, 0.030), (-0.12, 0.022), (0, 0.019), (0.12, 0.022), (wide, 0.030))])
    _jack_ears(upper, top, bend)
    upper.use("STEEL").bar(bend - X * 0.066, bend + X * 0.066, 0.0125)
    return lower, upper


def _jack_ears(upper, top, bend):
    """Two ears on one half of the V for the jack's front pin."""
    pin = leg(NOSE_JACK_SIDE, *NOSE_JACK_TOP)
    root = top + (bend - top) * (np.dot(pin - top, bend - top) / np.dot(bend - top, bend - top))
    for face in (-1, 1):
        aside = X * (NOSE_JACK_SIDE + face * 0.0200)
        link(upper.use("PAINT_GREY"), pin * [0, 1, 1] + aside, root * [0, 1, 1] + aside, 0.0190, 0.0240, 0.034,
             0.010, X)
    upper.use("STEEL").bar(pin - X * 0.029, pin + X * 0.029, 0.0092)


def locks(body, upper):
    """The downlock strut between the stay's knee and the leg, two pairs of links, with its springs."""
    bend, joint, lug = leg(0, *knee()), leg(0, *lock_joint()), leg(0, *DRAG_LUG)
    first = Part("GEAR_NOSE_LOCK_UPPER", bend, upper, detail=1).use("PAINT_GREY")
    second = Part("GEAR_NOSE_LOCK_LOWER", lug, body, detail=1).use("PAINT_GREY")
    for face in (-1, 1):
        link(first, bend + X * face * 0.0275, joint + X * face * 0.0275, 0.0215, 0.0175, 0.030, 0.010, X, 0.0060)
        link(second, joint + X * face * 0.0182, lug + X * face * 0.0182, 0.0175, 0.0160, 0.026, 0.008, X, 0.0060)
    second.use("STEEL").bar(joint - X * 0.034, joint + X * 0.034, 0.0060)
    springs = body.details("SPRINGS").use("STEEL")
    for face in (-1, 1):
        low, high = leg(face * 0.080, *DRAG_LOW) + UP * 0.004, leg(face * 0.080, *SPRING_LUG)
        springs.spring(low, low + (high - low) * 0.60, 0.0125, 0.0022, 9)
        springs.bar(low + (high - low) * 0.55, high, 0.0030)
    return first, second


def jack(body, upper):
    """The jack between the lever over the trunnion and the drag strut's upper half."""
    low, top = leg(NOSE_JACK_SIDE, *NOSE_LEVER), leg(NOSE_JACK_SIDE, *NOSE_JACK_TOP)
    way, long = unit(top - low), far(place(NOSE_LEVER), place(NOSE_JACK_TOP))
    rod = Part("GEAR_NOSE_JACK_ROD", low, body)
    cylinder = Part("GEAR_NOSE_JACK_CYLINDER", top, upper)
    rod.use("STEEL").washer(low, X, 0.0095, 0.019, 0.024)
    rod.turn(low, way, [(0.015, 0.012), (0.032, 0.016), (0.044, 0.017), (0.046, 0.014)])
    rod.use("CHROME").bar(low + way * 0.040, low + way * JACK_ROD, 0.0120)
    start = long - JACK_LONG
    cylinder.use("PAINT_GREY").turn(low, way, [
        (start, 0.0125), (start, 0.024), (start + 0.004, 0.027), (start + 0.032, 0.029), (start + 0.036, 0.0255),
        (long - 0.050, 0.0255), (long - 0.046, 0.028), (long - 0.026, 0.028), (long - 0.010, 0.014)], 18)
    cylinder.use("STEEL").washer(top, X, 0.0095, 0.020, 0.024)
    pipes = cylinder.details("PIPES").use("STEEL")
    side = unit(np.cross(X, way))
    side = side if np.dot(side, UP) > 0 else -side
    pipes.pipe([low + way * (long - 0.040) + side * 0.022, low + way * (long - 0.060) + side * 0.048,
                low + way * (start + 0.050) + side * 0.046, low + way * (start + 0.016) + side * 0.024], 0.0032)
    return rod, cylinder
