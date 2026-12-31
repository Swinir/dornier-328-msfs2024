"""The two control wheels: a wide U moulded in one piece round a big hub, taller and thicker at the outer horn, which
carries the switches.

Drawn from photo 035 (328-300 I-AIRX, same wheel) and 031 (328-110 CC-ACG), front view, scaled by the 178 mm wide
screens behind them: about 350 mm wide and 212 mm high. The depth is an estimate from the same photos.
Local axes: x to the right, y forward (away from the pilot), z up, with the turning axis along y through the origin.
Shapes are drawn for the captain's wheel, whose outer horn is on the left; the other one is its mirror.
"""
import math

import bpy
import numpy as np
from mathutils import Matrix, Vector

from blender import decals, kit
from blender.cockpit import fit, soft
from blender.cockpit.details import lay, screw
from blender.cockpit.names import YOKE
from blender.cockpit.rings import inset
from blender.cockpit.shapes import Solid, frame, place

DROP = 0.062  # from the turning axis down to the lowest edge of the wheel: estimate
# Middle line of the bar with its radius in the wheel's plane: x, height above the lowest edge, radius (photo 035).
OUTER = ((-0.119, 0.182, 0.032), (-0.130, 0.153, 0.031), (-0.149, 0.126, 0.0215), (-0.159, 0.096, 0.0175),
         (-0.159, 0.068, 0.0190), (-0.146, 0.042, 0.0205), (-0.116, 0.025, 0.0210), (-0.072, 0.0215, 0.0225),
         (0.0, 0.0215, 0.0235))
INNER = ((0.128, 0.170, 0.0195), (0.137, 0.144, 0.0195), (0.152, 0.117, 0.0165), (0.160, 0.092, 0.0165),
         (0.158, 0.062, 0.0185), (0.141, 0.037, 0.0200), (0.110, 0.025, 0.0210), (0.072, 0.0215, 0.0225),
         (0.0, 0.0215, 0.0235))
PAD = ((-0.0380, 0.033), (0.0380, 0.033), (0.0215, 0.113), (-0.0215, 0.113))      # corners, and their radii
PAD_ROUND = (0.0130, 0.0130, 0.0205, 0.0205)
FACE = -0.036  # the pilot's side of the hub


def bar(line):
    """One arm of the wheel, bent a little towards the pilot at its horn, thicker front to back than across."""
    points = [(x, -0.012 - 0.10 * max(0.0, z - 0.09), z - DROP, r) for x, z, r in line]
    path = soft.smooth_path(points, 5)
    return soft.rope(path[:, :3], path[:, 3], flat=1.12)


def body():
    """The wheel as one flowing shape."""
    one, other = bar(OUTER), bar(INNER)

    def hub(p):
        """A bell seen from the front, 118 mm high, that runs forward and gets a little smaller."""
        z = p[:, 2] + DROP
        shrink = 1 - 0.5 * np.clip(p[:, 1] - 0.03, 0, 1)
        half = np.interp(z, (0.0, 0.03, 0.05, 0.075, 0.10), (0.046, 0.052, 0.047, 0.042, 0.040)) * shrink
        top = np.hypot(p[:, 0], np.maximum(z - 0.076 * shrink, 0)) - half
        flat = np.maximum(top, 0.010 - z)
        ends = np.maximum(FACE - p[:, 1], p[:, 1] - 0.095)
        edge = np.maximum(np.stack([flat, ends], 1) + 0.012, 0)
        return np.linalg.norm(edge, axis=1) + np.minimum(np.maximum(flat, ends) + 0.012, 0) - 0.012
    whole = soft.join(lambda p: np.minimum(one(p), other(p)), hub, 0.026)
    # the outer horn has a flat face for the switches, the inner one three hollows for the fingers
    face = soft.pill((0.12, 0.05, 0.12), (-0.128, -0.0705, 0.168 - DROP), 0.004)
    whole = soft.cut(whole, face, 0.010)
    whole = soft.cut(whole, soft.ball((0.119, -0.016, 0.128 - DROP), 0.0135), 0.012)
    return whole


def pad(solid):
    """The three-sided pad in the middle of the hub: a dark gap, a rounded rim, a fine groove, and a face that bulges
    a little (img/fl_26707011172.jpg), with the two screws that hold it."""
    ring = fit.fine(fit.rounded(PAD, PAD_ROUND, 10), 0.012)
    face = frame((0, FACE - 0.0026, -DROP), (0, -1, 0))
    solid.plate(inset(ring, -0.0011), 0.008, "PLASTIC_BLACK", face @ place((0, 0, 0.0002)))
    rows = ((0.0, -0.006), (0.0, 0.0010), (0.0003, 0.0016), (0.0009, 0.0020), (0.0016, 0.0021), (0.0046, 0.0022),
            (0.0049, 0.0019), (0.0052, 0.0011), (0.0058, 0.0011), (0.0061, 0.0019), (0.0065, 0.0022), (0.0090, 0.0027))
    rings = [[(x, y, z) for x, y in inset(ring, by)] for by, z in rows]
    rings += [[(x * share, 0.068 + (y - 0.068) * share, z) for x, y, _ in rings[-1]]
              for share, z in ((0.75, 0.0032), (0.45, 0.0036), (0.15, 0.0038), (0.0, 0.0038))]
    solid.loft(rings, YOKE, face, caps=(False, False))
    for spot, turn in (((0.0, 0.0985, 0.0028), 35), ((0.0, 0.0445, 0.0028), -20)):
        screw(solid, face @ place(spot), 0.0026, "STEEL", turn)


AT = Vector((-0.122, -0.0462, 0.181 - DROP))  # the middle of the outer horn's switch plate
PLATE = ((0, -1, 0), (-0.26, 0, 1))           # the way it looks and its up
BUTTON = AT + Vector((0.0275, 0.0012, -0.017))
TCS = (-0.146, 0.135 - DROP)                  # across and up, on the far side of the outer horn
TRAVEL = 0.0015                               # of a button: estimate


def rockers(solid):
    """The double pitch trim switch: two cross-hatched rockers side by side."""
    face = frame(AT, *PLATE)
    for x in (-0.0083, 0.0083):
        for z, tilt in ((-0.0076, 10), (0.0076, -10)):
            key = face @ place((x, z, 0.0045), x=tilt)
            solid.box((0.0150, 0.0148, 0.007), "PLASTIC_BLACK", key, 0.0012, 1)
            for i in range(16):      # cross-hatched
                knob = key @ place((0.0032 * (i % 4 - 1.5), 0.0032 * (i // 4 - 1.5), 0.0034))
                solid.loft([[(x * half, y * half, z) for x, y in ((1, -1), (1, 1), (-1, 1), (-1, -1))]
                            for half, z in ((0.0013, 0.0), (0.0008, 0.0006))], "PLASTIC_BLACK", knob, (False, True))


def cap(solid):
    """The autopilot disconnect button's black cap."""
    solid.lathe([(0.0054, 0.001), (0.0050, 0.0040), (0.0, 0.0044)], "PLASTIC_BLACK", frame(BUTTON, (0, -1, 0)), 16)


def touch(solid, y):
    """The touch control steering button on the far side of the outer horn, where the jet has it; the turboprop's own
    place is not known. Its size is an estimate."""
    solid.lathe([(0.0068, -0.003), (0.0068, 0.0012), (0.0050, 0.0016), (0.0048, 0.0040), (0.0, 0.0045)],
                "PLASTIC_BLACK", frame((TCS[0], y, TCS[1]), (0, 1, 0)), 16)


def switches(solid):
    """The outer horn: a black plate with a wavy edge, the button's light blue ring and a ribbed oval slide below it
    (research photo img/fl_26707011172.jpg). The rockers and the button's cap move and are objects of their own."""
    at = AT
    face = frame(at, *PLATE)
    half = [(0.0055, -0.0240), (0.0085, -0.0185), (0.0170, -0.0175), (0.0190, -0.0145), (0.0190, 0.0145),
            (0.0170, 0.0175), (0.0085, 0.0185), (0.0055, 0.0240)]
    plate = [(0, -0.0262)] + half + [(0, 0.0262)] + [(-x, z) for x, z in half[::-1]]
    solid.plate(plate, 0.004, "PLASTIC_BLACK", face @ place((0, 0, 0.0025)), bevel=0.0008, steps=1)
    for z in (-0.0212, 0.0212):
        screw(solid, face @ place((0, z, 0.0024)), 0.0024, "CHROME")
    button = frame(BUTTON, (0, -1, 0))
    solid.lathe([(0.0082, 0), (0.0082, 0.0024), (0.0072, 0.0030), (0.0056, 0.0030), (0.0054, 0.0016)], "LINE_BLUE",
                button, 40)
    ribbed = frame(at + Vector((0.0200, 0.0012, -0.0375)), (0, -1, 0)) @ place(z=35)
    oval = [(0.0112 * math.cos(turn), 0.0088 * math.sin(turn)) for turn in (math.tau * i / 16 for i in range(16))]
    solid.plate(oval, 0.004, "PLASTIC_BLACK", ribbed @ place((0, 0, 0.003)), 0.0008, 1)
    for i in range(-3, 4):
        solid.box((0.0014, 0.0150 - 0.0016 * abs(i), 0.0016), "PANEL_DARK", ribbed @ place((0.0026 * i, 0, 0.0035)), 0)
    # the push-to-talk trigger behind the horn (its place from the crew manual's text, its shape an estimate)
    solid.box((0.013, 0.012, 0.024), "PLASTIC_BLACK", place((-0.128, 0.0165, 0.166 - DROP)), 0.003)
    tip = frame((0.130, -0.0405, 0.172 - DROP), (0, -1, 0.1))
    solid.lathe([(0.0088, -0.002), (0.0088, 0.0015), (0.0070, 0.0022), (0.0062, 0.0006), (0.0, 0.0006)],
                YOKE, tip, 18)


def build(into, side, parent, at):
    """One wheel hanging on its column. `side` is -1 for the captain and 1 for the first officer."""
    mirror = Matrix.Diagonal((-side, 1, 1, 1))
    shape = body()
    points, faces = soft.skin(shape, (-0.19, -0.075, -DROP - 0.01), (0.19, 0.11, 0.165), 0.0034, shape)
    tag = "L" if side < 0 else "R"
    wheel = Solid().add(points, faces, YOKE, mirror, normals=soft.facing(shape, points))
    made = wheel.thing("COCKPIT_YOKE_%s" % tag, into, parent, at, sharp=60)
    small = Solid()
    switches(small)
    pad(small)
    mirrored(small, mirror, side).thing("COCKPIT_YOKE_SWITCHES_%s" % tag, into, made)
    moving(into, made, mirror, side, tag)
    kit.moves(made, "CTL_YOKE_ROLL", [(0, {"turn": ((0, 1, 0), -85)}), (50, {}), (100, {"turn": ((0, 1, 0), 85)})])
    labels(into, made, side, tag)
    return made


def mirrored(solid, mirror, side):
    """A solid drawn for the captain's wheel, turned over for the other one."""
    for i, point in enumerate(solid.points):
        solid.points[i] = mirror @ point
    solid.faces = [face[::-1] for face in solid.faces] if side > 0 else solid.faces
    return solid


def moving(into, made, mirror, side, tag):
    """The trim switch and the two buttons of one wheel, each with its clip."""
    hit, place_, _, _ = made.ray_cast(mirror @ Vector((TCS[0], 0.2, TCS[1])), (0, -1, 0))
    if not hit:
        raise ValueError("the horn is not where the TCS button belongs")
    inwards = {"slide": (0, TRAVEL, 0)}
    for name, draw, pivot, keys in (
            ("TRIM", rockers, AT, [(0, {"turn": ((1, 0, 0), 10)}), (50, {}), (100, {"turn": ((1, 0, 0), -10)})]),
            ("AP_DISC", cap, BUTTON, [(0, {}), (100, inwards)]),
            ("TCS", lambda solid: touch(solid, place_.y), Vector((TCS[0], place_.y, TCS[1])),
             [(0, {}), (100, {"slide": (0, -TRAVEL, 0)})])):
        solid = Solid()
        draw(solid)
        thing = mirrored(solid, mirror, side).thing("COCKPIT_YOKE_%s_%s" % (name, tag), into, made,
                                                    pivot=mirror @ pivot)
        kit.moves(thing, "CTL_%s_%s" % (name, tag), keys)


def labels(into, made, side, tag):
    """The small white names round the switches, as far as photo 035 shows them, and the maker's script on the pad."""
    base = made.matrix_world.translation
    skin = decals.surface(made)
    for name, text, x, z in (("PTT", "PTT", 0.155, 0.150), ("AP", "AP", 0.098, 0.178), ("DN", "DN", 0.133, 0.208)):
        spot = base + Vector((side * x, -0.0465, z - DROP))
        decals.label("COCKPIT_YOKE_%s_%s" % (name, tag), text, 0.0028, spot, (0, -1, 0), (0, 0, 1), skin, into,
                     "DECAL_COCKPIT", (0.82, 0.81, 0.76), parent=made)
    script = decals.label("COCKPIT_YOKE_TYPE_%s" % tag, "Dornier 328", 0.0050, base + Vector((0, FACE, 0.068 - DROP)),
                          (0, -1, 0), (-0.45, 0, 1), None, into, "DECAL_COCKPIT", (0.75, 0.78, 0.85), parent=made)
    lay(script, bpy.data.objects["COCKPIT_YOKE_SWITCHES_" + tag], 0.004, 0.0003)
