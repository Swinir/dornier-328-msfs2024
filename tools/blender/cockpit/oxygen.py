"""The crew's oxygen masks with their smoke goggles, as the operating manual describes them (sections 07-02-00 and
17-01-00): the pilots' lie open in the side consoles, held by plastic retainers, the observer's in a cup in the left
rack. Sizes are estimates."""
import math

from mathutils import Vector

from blender.cockpit import fit, soft
from blender.cockpit.details import PALE, text
from blender.cockpit.shapes import place


def mask(solid, at, side=1):
    """A quick-donning mask on its face: the regulator with its knob on top, the red donning lever, the inflatable
    harness folded round it. y points away from the hose, z out of the stowage."""
    solid.lathe([(0.046, 0.002), (0.050, 0.010), (0.044, 0.022), (0.032, 0.030)], "RUBBER", at, 18)
    solid.lathe([(0.033, 0.024), (0.034, 0.038), (0.0325, 0.0425), (0.029, 0.045), (0.022, 0.0455), (0.021, 0.047),
                 (0.021, 0.0515), (0.020, 0.0540), (0.017, 0.055), (0, 0.0545)], "PLASTIC_BLACK", at, 18)
    for i in range(12):             # the grip round the knob
        rib = at @ place((0, 0, 0.0495), z=30 * i) @ place((0, 0.0212, 0))
        solid.box((0.0014, 0.0030, 0.0070), "PLASTIC_BLACK", rib, 0.0004, 1)
    solid.box((0.012, 0.040, 0.010), "RED", at @ place((-side * 0.038, 0.004, 0.034), z=side * 8), 0.003, 1)
    solid.box((0.026, 0.030, 0.018), "PLASTIC_BLACK", at @ place((0, -0.040, 0.022)), 0.005, 1)
    for way in (-1, 1):
        loop = soft.smooth_path([(way * 0.012, 0.050, 0.014), (way * 0.044, 0.050, 0.016), (way * 0.060, 0.022, 0.015),
                                 (way * 0.060, -0.024, 0.014), (way * 0.042, -0.054, 0.013),
                                 (way * 0.012, -0.056, 0.015)], 3)
        solid.tube([at @ Vector(p) for p in loop], [0.0062] * len(loop), "FABRIC", sides=12)


def goggles(solid, at):
    """Smoke goggles: a soft frame with a clear lens, under their strap."""
    rings = []
    for z, grow in ((0.000, -0.0050), (0.002, -0.0016), (0.006, 0.0), (0.012, -0.0010), (0.018, 0.0), (0.024, -0.0004),
                    (0.0275, -0.0022), (0.0300, -0.0056), (0.0304, -0.0090), (0.0290, -0.0105)):
        wide, high = 0.076 + grow, 0.036 + grow
        rings.append([(x, y, z) for x, y in fit.rounded(
            [(-wide, -high), (wide, -high), (wide, high), (-wide, high)], 0.026 + grow, 8)])
    solid.loft(rings, "RUBBER", at, caps=(True, False))
    lens = fit.rounded([(-0.066, -0.026), (0.066, -0.026), (0.066, 0.026), (-0.066, 0.026)], 0.016, 8)
    solid.plate(lens, 0.002, "SCREEN_GLASS", at @ place((0, 0, 0.0296)))
    strap = [(0.0395 * math.cos(math.pi * i / 16), 0.0345 * math.sin(math.pi * i / 16) ** 0.35) for i in range(17)]
    solid.loft([[(x, y, z + lift) for lift, x in ((0, 0.009), (0, 0.031), (0.0016, 0.031), (0.0016, 0.009))]
                for y, z in strap], "BELT", at)


def console(solid, at, side, into, tag):
    """A pilot's stowage: a dark tray with a pale rim, the mask between its retainers, the goggles behind it."""
    solid.mark(0.158, 0.236, "BLACK", at @ place((0, -0.040, 0.0012)))
    for x, y, wide, long in ((-0.082, -0.040, 0.006, 0.248), (0.082, -0.040, 0.006, 0.248), (0, 0.081, 0.158, 0.006),
                             (0, -0.161, 0.158, 0.006)):
        solid.box((wide, long, 0.012), "PLASTIC_GREY", at @ place((x, y, 0.004)), 0.002, 1)
    here = at @ place((0, 0.006, 0.001))
    mask(solid, here, side)
    for way in (-1, 1):
        solid.box((0.004, 0.062, 0.030), "PLASTIC_GREY", here @ place((way * 0.071, 0, 0.016), y=way * 12), 0.0015, 1)
    goggles(solid, at @ place((0, -0.110, 0.002)))
    y = 0.0905 if side > 0 else -0.1720      # the tiller's base stands before the captain's
    text(into, "OXYGEN_" + tag, "OXYGEN MASK   TO STOW", 0.0055, at @ place((0, y, 0.0012)), "plain", PALE)


def observer(solid, at, into):
    """The observer's mask in its cup on the left rack."""
    solid.lathe([(0.074, 0), (0.074, 0.030), (0.070, 0.034), (0.066, 0.030), (0.064, 0.004), (0, 0.003)],
                "PLASTIC_GREY", at, 24)
    mask(solid, at @ place((0, 0, 0.006)))
    text(into, "OBSERVER_OXYGEN", "OXYGEN MASK\nOBSERVER", 0.0075, at @ place((0, 0.090, 0.0004)), "plain", PALE)
