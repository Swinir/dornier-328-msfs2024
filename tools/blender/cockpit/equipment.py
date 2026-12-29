"""Pockets and small things on the racks behind the pilots, the captain's torch, and the closed stowage in the doorway.

The operating manual (07-02-00) keeps axe, extinguisher, breathing hood and the observer's life vest inside the
"flight compartment step stowage" behind an access door, and one torch on the left console; so none of them hangs in
the open. Pockets and hooks are estimates."""
import math

from mathutils import Vector

from blender.cockpit import fit, soft
from blender.cockpit.details import PALE, REDDISH, screw, text
from blender.cockpit.names import BLUE
from blender.cockpit.places import DOORWAY, FLOOR, KNEE, RACK_Y
from blender.cockpit.shapes import Solid, frame, place

FORWARD = Vector((0, 1, 0))


def on_rack(x, z, lift=0.006):
    """A matrix on a rack's front: x to the left as one looks at it, y up, z out of it."""
    return frame((x, RACK_Y + lift, z), FORWARD)


def torch(solid, at):
    """A torch in two spring clips; `at` has z along it and -y towards what it hangs on."""
    solid.lathe([(0, -0.085), (0.014, -0.085), (0.016, -0.080), (0.016, 0.040), (0.0175, 0.045), (0.0235, 0.066),
                 (0.0240, 0.086), (0.0215, 0.088), (0.0205, 0.082)], "PLASTIC_BLACK", at, 20)
    solid.lathe([(0.0205, 0.083), (0, 0.084)], "LAMP_GLASS", at, 16)
    solid.box((0.008, 0.006, 0.022), "RED", at @ place((0, 0.016, 0.015)), 0.002, 1)
    for z in (-0.060, 0.025):
        solid.lathe([(0.0165, z - 0.006), (0.0178, z - 0.006), (0.0178, z + 0.006), (0.0165, z + 0.006)], "STEEL",
                    at, 20)
        solid.box((0.020, 0.012, 0.012), "STEEL", at @ place((0, -0.021, z)), 0.002, 1)


def pocket(solid, at, wide, high, books):
    """A document pocket: a sewn front that bulges, with manuals standing in it. `books` are (width, height,
    thickness, material)."""
    rings = []
    for share in (0.0, 0.12, 0.35, 0.7, 1.0):
        z, bulge = -high / 2 + high * share, 0.030 + 0.012 * math.sin(math.pi * share)
        rings.append([(wide / 2 * a, z, bulge * b) for a, b in (
            (1.0, 0.0), (1.0, 0.7), (0.92, 1.0), (0.4, 1.06), (-0.4, 1.06), (-0.92, 1.0), (-1.0, 0.7),
            (-1.0, 0.0))][::-1])
    solid.loft(rings, "LEATHER", at, caps=(True, False), closed=False)
    solid.tube([at @ Vector(p) for p in rings[-1]], [0.0035] * 8, "BELT", sides=6)
    depth = 0.008
    for i, (w, h, thick, name) in enumerate(books):
        shift, tilt = (wide - w) * 0.4 * (-1) ** i, 1.5 * (-1) ** i
        solid.box((w, h, thick), name, at @ place((shift, h / 2 - high / 2 + 0.006, depth + thick / 2), z=tilt), 0.002,
                  1)
        solid.box((w - 0.008, 0.003, thick - 0.003), "PLASTIC_WHITE",
                  at @ place((shift, -high / 2 + h + 0.0065, depth + thick / 2), z=tilt), 0)
        depth += thick + 0.002


def door_slider(solid):
    """The white plate with a slider between green and red on the right rack's edge (photo 032, through its camera).
    What it works is not known; it stands at green."""
    at = frame((DOORWAY, RACK_Y - 0.068, 0.075), (-1, 0, 0))
    ring = fit.rounded([(-0.028, -0.062), (0.028, -0.062), (0.028, 0.062), (-0.028, 0.062)], 0.006, 3)
    solid.plate(ring, 0.003, "PLASTIC_WHITE", at @ place((0, 0, 0.003)), 0.001, 1)
    for z, name in ((0.029, "LAMP_GLASS_GREEN"), (-0.029, "RED")):
        solid.box((0.014, 0.044, 0.001), name, at @ place((0.004, z, 0.0032), z=-8), 0.0004, 1)
    solid.box((0.004, 0.088, 0.0012), "BLACK", at @ place((-0.010, 0, 0.0032), z=-8), 0)
    solid.box((0.016, 0.012, 0.009), "PLASTIC_BLACK", at @ place((-0.005, 0.034, 0.0075), z=-8), 0.003)


def coat_hook(solid, x):
    """A small folding hook high on a rack."""
    at = on_rack(x, 0.420, 0.0)
    solid.box((0.026, 0.050, 0.004), "CHROME", at @ place((0, 0, 0.002)), 0.0015, 1)
    solid.tube([at @ Vector(tuple(p)) for p in soft.smooth_path(
        [(0, 0.010, 0.004), (0, 0.004, 0.026), (0, -0.016, 0.034), (0, -0.018, 0.046), (0, 0.000, 0.050)], 3)],
        [0.0035] * 13, "CHROME", sides=8)


def flap_unit(solid, into):
    """The front of the flap control unit in the left rack (operating manual 02-03-00): lamps in a column, two buttons,
    a slot, a type plate and a handle. Its size is an estimate from the plan."""
    at = on_rack(-0.395, -0.330, 0.0085)
    solid.box((0.092, 0.285, 0.005), "PANEL_DARK", at @ place((0, 0, -0.0025)), 0.001, 1)
    for x in (-0.036, 0.034):
        for y in (0.120, 0.045, -0.038, -0.122):
            screw(solid, at @ place((x, y, 0)), 0.0036)
    for y in (0.115, 0.008):
        solid.lathe([(0.0050, 0), (0.0050, 0.0030), (0.0042, 0.0038), (0, 0.0038)], "PLASTIC_GREY",
                    at @ place((-0.021, y, 0)), 12)
    for i in range(13):
        solid.mark(0.0048, 0.0048, "LAMP_GLASS_RED", at @ place((-0.016, 0.1035 - 0.0070 * i, 0.0004)))
        solid.mark(0.0300, 0.0022, "PLASTIC_WHITE", at @ place((0.006, 0.1035 - 0.0070 * i, 0.0004)))
    solid.mark(0.064, 0.007, "BLACK", at @ place((0, -0.010, 0.0004)))
    solid.box((0.062, 0.060, 0.0014), "BARE_METAL", at @ place((0, -0.070, 0.0004)), 0.0005, 1)
    solid.tube([at @ Vector(p) for p in ((0, -0.106, 0), (0, -0.106, 0.016), (0, -0.136, 0.016), (0, -0.136, 0))],
               [0.0038] * 4, "STEEL", sides=8)
    text(into, "FCU", "FLAP CONTROL UNIT", 0.0052, at @ place((0, 0.1335, 0.0004)), "plain", PALE)


def step_stowage(solid, into):
    """The access door of the emergency stowage, flush in the step of the doorway: its place from the plan in the
    operating manual, its size an estimate."""
    at = place((0.0, -3.290, FLOOR + 0.0045))
    ring = fit.rounded([(-0.270, -0.115), (0.270, -0.115), (0.270, 0.115), (-0.270, 0.115)], 0.016, 4)
    solid.plate(ring, 0.005, "BARE_METAL", at, 0.0015, 1)
    for x in (-0.200, 0.200):
        solid.lathe([(0.017, 0), (0.017, 0.0016), (0.013, 0.0020), (0, 0.0016)], "STEEL", at @ place((x, 0.070, 0)), 18)
        solid.mark(0.020, 0.0035, "BLACK", at @ place((x, 0.070, 0.0024), z=30))
    text(into, "STOWAGE", "EMERGENCY EQUIPMENT\nAXE   EXTINGUISHER   BREATHING HOOD", 0.0110,
         at @ place((0, -0.020, 0.0004)), "boxed", REDDISH)


def build(into):
    """Everything on the racks and in the doorway, and the captain's torch on his console where photo 035 has its
    sign."""
    solid = Solid()
    door_slider(solid)
    flap_unit(solid, into)
    step_stowage(solid, into)
    solid.thing("COCKPIT_EMERGENCY_GEAR", into)
    paper = Solid()
    pocket(paper, on_rack(-0.640, -0.330), 0.300, 0.240,
           [(0.215, 0.300, 0.012, BLUE), (0.215, 0.305, 0.009, "PLASTIC_BLACK"), (0.150, 0.215, 0.006, "RED")])
    side = frame((DOORWAY, RACK_Y - 0.230, -0.300), (-1, 0, 0))
    pocket(paper, side, 0.300, 0.230, [(0.215, 0.302, 0.010, "PLASTIC_WHITE"), (0.215, 0.296, 0.008, BLUE)])
    for x in (-0.720, 0.520):
        coat_hook(paper, x)
    paper.thing("COCKPIT_POCKETS", into)
    lamp = Solid()
    torch(lamp, frame((-KNEE + 0.031, -2.030, -0.500), (0, 1, 0), (1, 0, 0)))
    lamp.thing("COCKPIT_TORCH", into)
