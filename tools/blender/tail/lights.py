"""The two logo lights under the tailplane. The 328-100 has no lamp on top of its fin: its operating manual names one
anti-collision light, under the belly, and no photo shows another."""
from mathutils import Vector

from blender.tail import solids
from blender.tail.details import add, on_stab
from blender.tail.tailplane import LAMP, LAMP_SIZE

AIM = Vector((0.0, -19.2, 2.6))  # the middle of the fin's side, which the logo lights shine on; an estimate
DEEP = 0.050                     # depth of the logo lights' cups, an estimate


def logo(into, sign):
    """One logo light, flush in the hole of the tailplane's lower skin. Photos 093, 106 and 117 show them shining; 084,
    090 and 103 show the left one off."""
    name, (back, out) = "R" if sign > 0 else "L", LAMP
    foot = on_stab(back, out, sign, -1)
    down = (on_stab(back, out + 0.03, sign, -1) - foot).cross(on_stab(back + 0.03, out, sign, -1) - foot).normalized()
    down = down if down.z < 0 else -down
    across = Vector((0, 1, 0)).cross(down).normalized()
    along = down.cross(across)
    rim = LAMP_SIZE
    cup = [(rim, 0.0), (rim, -DEEP), (0.0, -DEEP)]
    add("TAIL_LIGHT_LOGO_CUP_" + name, [solids.turned(foot, across, along, cup, 20)], "BLACK", into)
    ring = [(rim + 0.004, -0.001), (rim + 0.003, 0.0015), (rim - 0.005, 0.0015), (rim - 0.006, -0.001)]
    add("TAIL_LIGHT_LOGO_RING_" + name, [solids.turned(foot, across, along, ring, 20)], "BARE_METAL", into)
    glass = [(rim - 0.004, 0.0), (0.7 * rim, 0.0012), (0.0, 0.002)]
    add("TAIL_LIGHT_LOGO_GLASS_" + name, [solids.turned(foot, across, along, glass, 20)], "LAMP_GLASS", into, None, 0)
    beam = (down * 1.6 + (AIM - foot).normalized()).normalized()
    side = Vector((0, 1, 0)).cross(beam).normalized()
    behind, other = foot - down * (DEEP - 0.012), beam.cross(side)
    bowl = [(0.036, 0.020), (0.030, 0.008), (0.018, 0.002), (0.0, 0.0)]
    add("TAIL_LIGHT_LOGO_REFLECTOR_" + name, [solids.turned(behind, side, other, bowl, 20)], "REFLECTOR", into)
    bulb = [(0.007, 0.001), (0.007, 0.013), (0.004, 0.017), (0.0, 0.018)]
    add("TAIL_LIGHT_LOGO_" + name, [solids.turned(behind, side, other, bulb, 10)], "LIGHT_WHITE", into, None, 0)


def build(into):
    """Both lights."""
    for sign in (1, -1):
        logo(into, sign)
