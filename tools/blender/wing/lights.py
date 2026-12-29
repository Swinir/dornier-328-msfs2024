"""The wing tips' lights: at the rear end of the raked tip a red (left) or green (right) navigation light and right
behind it a clear white strobe, in one housing (operating manual, pages 67 and 753; photos 010, 043, 099 and one of
D-CDAX). The landing and taxi lights are not on the wing: they are in the landing gear's fairing and on the nose leg."""
import math

from blender.wing import shape
from blender.wing.sheet import Sheet

HOUSING = (10.466, 9.560)  # its middle, across and behind the nose: photos 010, 043 and 099
NAV, STROBE = -0.032, 0.036  # the lamps' middles behind that of the housing: scaled by eye in the photo of D-CDAX


def dome(sheet, centre, size, material, start=0.0, rings=6, around=16):
    """Part of an egg: from its front pole back to a share `start` of its length (0 is half, -1 the whole egg).
    `size` is its half width across, half length and half height."""
    lines = []
    for i in range(rings + 1):
        turn = math.acos(start) * i / rings
        along, out = math.cos(turn) * size[1], math.sin(turn)
        lines.append([(centre[0] + math.cos(math.tau * k / around) * out * size[0], centre[1] + along,
                       centre[2] + math.sin(math.tau * k / around) * out * size[2]) for k in range(around + 1)])
    sheet.loft(lines, material)


def lamp(into, side, letter, name, centre, size, kinds):
    """A lamp's glass, what shines in it, and a polished dish behind that, looking outwards past the tip. `kinds` are
    the materials of the light and the glass."""
    cover, bulb, dish = Sheet(side), Sheet(side), Sheet(side)
    dome(cover, centre, size, kinds[1], start=-1.0)
    cover.make("WING_%s_GLASS_%s" % (name, letter), into)
    dome(bulb, centre, [part * 0.45 for part in size], kinds[0], start=-1.0, rings=7, around=10)
    bulb.make("WING_LIGHT_%s_%s" % (name, letter), into)
    rim = []
    for i in range(16):
        one, other = math.cos(math.tau * i / 16) * 0.8, math.sin(math.tau * i / 16) * 0.8
        rim.append((centre[0] - size[0] * 0.5, centre[1] + size[1] * one, centre[2] + size[2] * other))
    middle = (rim[0][0] - 0.004, *centre[1:])
    for one, other in zip(rim, rim[1:] + rim[:1]):
        dish.add((one, other, middle), "REFLECTOR")
    back = [(x - 0.007, y, z) for x, y, z in rim]
    dish.strip(rim + rim[:1], back + back[:1], "REFLECTOR")
    dish.add(back, "REFLECTOR")
    dish.make("WING_%s_DISH_%s" % (name, letter), into)


def make(into):
    """Both tips' lamps with their housings."""
    for side, letter in ((-1, "L"), (1, "R")):
        x, back = HOUSING
        height = sum(shape.surface(x, 0.5, upper)[2] for upper in (True, False)) / 2
        housing = Sheet(side)
        dome(housing, (x, -back, height), (0.020, 0.085, 0.017), "BLACK", start=-1.0, rings=10)
        housing.make("WING_TIP_LIGHT_HOUSING_" + letter, into)
        kinds = ("LIGHT_RED", "LAMP_GLASS_RED") if side < 0 else ("LIGHT_GREEN", "LAMP_GLASS_GREEN")
        lamp(into, side, letter, "NAV", (x + 0.002, -back - NAV, height), (0.026, 0.031, 0.021), kinds)
        lamp(into, side, letter, "STROBE", (x + 0.002, -back - STROBE, height), (0.026, 0.029, 0.021),
             ("LIGHT_WHITE", "LAMP_GLASS"))
