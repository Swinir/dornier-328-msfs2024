"""The two lamps on the nose leg: housing with mirror and holder, and the glass as an object of its own."""
import numpy as np

from blender.gear.nose_body import FORE, RACK, UP, X, leg
from blender.gear.plates import block, link
from blender.gear.sizes import LAMP
from blender.gear.solids import Part, unit


def lamps(body):
    """For each side the housing and its glass."""
    made = []
    for side, tag in ((-1, "_L"), (1, "_R")):
        middle, size = leg(side * LAMP["half"], LAMP["ahead"], LAMP["along"]), LAMP["radius"]
        way = unit(FORE - UP * 0.06)
        part = Part("GEAR_NOSE_LAMP" + tag, middle, body)
        part.use("BLACK").turn(middle, way, [
            (-0.060, 0), (-0.060, 0.018), (-0.055, 0.026), (-0.030, 0.046), (-0.006, size - 0.006), (0, size - 0.001),
            (0.012, size), (0.016, size - 0.002), (0.016, size - 0.006), (0.004, size - 0.007), (-0.004, size - 0.010),
            (-0.030, 0.032), (-0.040, 0)], 28)
        part.use("REFLECTOR").turn(middle, way, [
            (-0.036, 0), (-0.034, 0.020), (-0.022, 0.040), (-0.002, size - 0.0085), (-0.004, size - 0.0095),
            (-0.026, 0.039), (-0.038, 0.018), (-0.040, 0)], 28)
        part.use("LIGHT_WHITE").turn(middle, way, [(-0.034, 0.006), (-0.020, 0.006), (-0.016, 0)], 10)
        part.use("STEEL").washer(middle + way * 0.010, way, size - 0.001, size + 0.0035, 0.010, 28, 0.001)
        block(part, middle + way * 0.010 - UP * (size + 0.006), X, UP, 0.012, 0.016, 0.010, 0.001)
        link(part.use("PAINT_GREY"), middle - way * 0.030 - X * side * 0.020, leg(side * 0.110, 0.010, RACK + 0.062),
             0.016, 0.020, 0.024, 0.008, unit(np.cross(X, way)))
        part.use("STEEL").bar(leg(side * 0.055, 0.030, RACK + 0.078),
                              leg(side * (LAMP["half"] - 0.035), 0.010, RACK + 0.075), 0.0085)
        part.details("WIRE").use("BLACK").pipe([
            middle - way * 0.055, middle - way * 0.085 + UP * 0.030, leg(side * 0.115, 0.034, LAMP["along"] + 0.10),
            leg(side * 0.050, 0.040, LAMP["along"] + 0.14)], 0.0045)
        glass = Part("GEAR_NOSE_LAMP_GLASS" + tag, middle, body)
        glass.use("LAMP_GLASS").turn(middle, way, [(0.0060, 0), (0.0060, size - 0.0085), (0.0095, size - 0.0085),
                                                   (0.0115, size - 0.016), (0.0140, 0)], 28)
        made += [part, glass]
    return made
