"""The entrance: the partition in front with the frame of the cockpit's door, the attendant's folded seat with the sign
box over it, the beam over the passenger door, the tied curtain, the handset and the panel of the cabin's lights.

All from sharp photos of two operators' 328-110 (.local/parts/research/photos_inside/cabin.md, THIRD LOOK). The door
itself, one leaf hinged on the right, belongs to the cockpit: tools/blender/cockpit. Sizes are read off the photos,
about 3 cm."""
import math

from mathutils import Vector

from blender import decals
from blender.cabin import section
from blender.cabin.parts import Parts, soft
from blender.cabin.places import AISLE_FLOOR, DOORWAY, DOORWAY_CUT, DOORWAY_TOP, FRONT, WINDBREAK

WHITE, COVER, LIGHT, RED = "PLASTIC_WHITE", "FABRIC", "TRIM_LIGHT", (0.62, 0.015, 0.012)
FOOT = AISLE_FLOOR - 0.01
JAMB = 3.588   # the front partition's thickness begins here, level with the front of the cockpit's door
SEAT = (-0.685, -0.345)  # the attendant's seat: between the passenger door and the cockpit's doorway
BEAM = -0.655


def board(parts, back, inner, gap, low, high, side, ahead, off=0.022):
    """A covered pad on a partition: straight beside the aisle, round at the top, its outer side along the lining."""
    count, top = 6, high - 0.13
    line = [(side * inner, low)]
    for i in range(count + 1):
        z = low + (top - low) * i / count
        line.append((side * (section.half_width(back, z) - gap), z))
    end = section.half_width(back, high) - gap
    corner = soft([line[-1], (side * end, high), (side * (end - 0.150), high)], 0.200, 5)[6:12]
    line += corner[1:] + soft([(side * end, high), (side * inner, high), (side * inner, low)], 0.050, 3)[4:8]
    parts.plate([(x, -back, z) for x, z in line], (0, ahead * off, 0), COVER)


def front(into):
    parts = Parts()
    cut = DOORWAY_TOP - DOORWAY_CUT
    for side in (-1, 1):
        parts.wall(FRONT, side * DOORWAY, FOOT, 1.0, side, -1, WHITE)
    xs = [DOORWAY * i / 4 for i in range(-4, 5)]
    parts.band([(x, -FRONT, DOORWAY_TOP) for x in xs], [(x, -FRONT, section.ceiling(FRONT, x) + 0.004) for x in xs],
               (0, -1, 0), WHITE)
    for back, ahead in ((FRONT, -1), (JAMB, 1)):  # the corner is seen from both sides
        parts.face([(DOORWAY - DOORWAY_CUT, -back, DOORWAY_TOP), (DOORWAY, -back, DOORWAY_TOP), (DOORWAY, -back, cut)],
                   (0, ahead, 0), WHITE)
    frame = [(-DOORWAY, FOOT), (-DOORWAY, DOORWAY_TOP), (DOORWAY - DOORWAY_CUT, DOORWAY_TOP), (DOORWAY, cut),
             (DOORWAY, FOOT)]  # the opening, its corner cut on the right
    for (x0, z0), (x1, z1), way in zip(frame, frame[1:], ((1, 0, 0), (0, 0, -1), (-1, 0, -1), (-1, 0, 0))):
        parts.face([(x0, -JAMB, z0), (x0, -FRONT, z0), (x1, -FRONT, z1), (x1, -JAMB, z1)], way, "BARE_METAL")
    board(parts, FRONT, 0.345, 0.070, -0.940, 0.330, 1, -1)
    board(parts, FRONT + 0.022, 0.365, 0.085, -0.900, -0.380, 1, -1, 0.024)  # the pocket
    for x in (0.440, 0.610):
        parts.box((x, -FRONT - 0.002, 0.375), (0.115, 0.004, 0.022), "PLASTIC_GREY")
    parts.made("CABIN_FRONT_PARTITION", into)


def padded(parts, middle, wide, low, high, back, thick, material, radius=0.030):
    """An upright pad with round corners, its rear `back` metres behind the nose."""
    line = soft([(middle - wide / 2, low), (middle + wide / 2, low), (middle + wide / 2, high),
                 (middle - wide / 2, high)], radius)
    parts.plate([(x, -back, z) for x, z in line], (0, -thick, 0), material)


def attendant(into):
    """The folded seat on its box, facing aft, with two pads and the harness."""
    parts, x, wide = Parts(), sum(SEAT) / 2, SEAT[1] - SEAT[0]
    parts.box((x, -FRONT - 0.075, (FOOT - 0.640) / 2), (wide, 0.150, -0.640 - FOOT), WHITE)
    parts.box((x, -FRONT - 0.080, -0.628), (wide + 0.012, 0.166, 0.030), LIGHT)
    parts.box((x, -FRONT - 0.151, -0.905), (wide - 0.040, 0.004, 0.190), LIGHT)
    parts.box((x + 0.100, -FRONT - 0.154, -0.870), (0.070, 0.003, 0.036), "PLASTIC_GREY")
    parts.box((x + 0.083, -FRONT - 0.156, -0.870), (0.028, 0.003, 0.030), "RED")
    parts.box((x - 0.110, -FRONT - 0.154, -0.870), (0.016, 0.004, 0.016), "PLASTIC_BLACK")
    arc = [(x + 0.147 * math.cos(math.pi * k / 10), -0.405 + 0.147 * math.sin(math.pi * k / 10)) for k in range(11)]
    pan = [(x - 0.147, -0.620), (x + 0.147, -0.620), *arc]
    parts.plate([(a, -FRONT - 0.100, z) for a, z in pan], (0, -0.036, 0), WHITE)
    padded(parts, x, wide, -0.620, 0.405, FRONT, 0.018, COVER, 0.012)
    padded(parts, x, 0.310, -0.560, 0.100, FRONT + 0.018, 0.045, COVER)
    padded(parts, x, 0.310, 0.112, 0.395, FRONT + 0.018, 0.062, COVER)
    for way in (-1, 1):
        parts.box((x + way * 0.080, -FRONT - 0.066, -0.080), (0.044, 0.005, 0.370), "BELT")
        parts.box((x + way * 0.080, -FRONT - 0.071, -0.200 - way * 0.020), (0.052, 0.012, 0.060), "STEEL")
    parts.made("CABIN_ATTENDANT_SEAT", into)


def sign_box(into):
    """Over the seat: a blank flap, the lit signs, EXIT with arrows, three small plates and a loudspeaker."""
    parts, low = Parts(), 0.415
    xs = [SEAT[1] + (SEAT[0] - SEAT[1]) * i / 5 for i in range(6)]
    line = [(xs[0], low), *((x, section.ceiling(FRONT + 0.045, x) - 0.003) for x in xs), (xs[-1], low)]
    parts.plate([(x, -FRONT, z) for x, z in line], (0, -0.045, 0), WHITE)
    face = FRONT + 0.045

    def tile(x, z, wide, high, material, deep=0.002):
        parts.box((x, -face - deep / 2, z), (wide, deep, high), material)
    tile(-0.410, 0.667, 0.092, 0.088, LIGHT)
    tile(-0.455, 0.514, 0.196, 0.172, LIGHT, 0.003)
    for x, z, wide, high in ((-0.499, 0.578, 0.082, 0.026), (-0.411, 0.578, 0.082, 0.026),
                             (-0.455, 0.544, 0.170, 0.024)):
        tile(x, z, wide, high, "BLACK", 0.005)
    tile(-0.455, 0.481, 0.170, 0.076, WHITE, 0.005)
    for way in (-1, 1):
        tip = -0.455 + way * 0.076
        parts.face([(tip, -face - 0.0055, 0.480), (tip - way * 0.018, -face - 0.0055, 0.500),
                    (tip - way * 0.018, -face - 0.0055, 0.460)], (0, -1, 0), "RED")
    for z, material in ((0.566, "RED"), (0.530, "PLASTIC_GREY")):
        tile(-0.590, z, 0.034, 0.031, material)
    parts.face([(-0.607, -face - 0.001, 0.510), (-0.573, -face - 0.001, 0.510), (-0.590, -face - 0.001, 0.494)],
               (0, -1, 0), "RED")
    for i in range(6):
        tile(-0.614 + 0.0095 * i, 0.455, 0.0045, 0.052, "PLASTIC_GREY", 0.003)
    parts.made("CABIN_SIGN_BOX", into)
    decals.label("CABIN_EXIT_FRONT", "EXIT", 0.036, (-0.455, -face - 0.0054, 0.480), (0, -1, 0), (0, 0, 1), None, into,
                 colour=RED, width=0.110)
    decals.label("CABIN_TOILET_SIGN", "TOILET OCCUPIED", 0.011, (-0.455, -face - 0.0054, 0.544), (0, -1, 0), (0, 0, 1),
                 None, into, colour=(0.75, 0.22, 0.02), width=0.160)


def beam(into):
    """The beam between the sign box and the windbreak, with the lit sign, and the curtain tied at its front end."""
    parts, end = Parts(), WINDBREAK[0]
    parts.box((BEAM, -(FRONT + end) / 2, 0.558), (0.034, end - FRONT, 0.076), WHITE)
    parts.box((BEAM + 0.018, -4.020, 0.558), (0.014, 0.300, 0.066), LIGHT)
    parts.made("CABIN_ENTRANCE_BEAM", into)
    decals.label("CABIN_EXIT_ENTRANCE", "EXIT", 0.040, (BEAM + 0.0255, -4.020, 0.558), (1, 0, 0), (0, 0, 1), None, into,
                 colour=RED, width=0.150)
    cloth, rings = Parts(), []
    for z, wide in ((0.520, 1.0), (0.300, 0.95), (0.020, 0.62), (-0.060, 0.55), (-0.200, 0.80), (-0.600, 1.0),
                    (-0.930, 1.05)):
        ring = []
        for k in range(16):
            far, turn = (0.042 if k % 2 else 0.026) * wide, math.tau * k / 16
            ring.append((-0.728 + far * math.cos(turn), -3.650 + 0.65 * far * math.sin(turn), z))
        rings.append(ring)
    cloth.loft(rings, COVER)
    cloth.made("CABIN_CURTAIN", into, sharp=100.0)


def panel(into):
    """The handset and the attendant's panel of the cabin's lights, on the narrow wall beside the passenger door."""
    parts = Parts()
    parts.box((-0.835, -FRONT - 0.016, 0.060), (0.066, 0.032, 0.250), "PLASTIC_BLACK")
    for z in (0.120, -0.025):
        parts.box((-0.835, -FRONT - 0.040, z), (0.044, 0.020, 0.052), "PLASTIC_BLACK")
    parts.box((-0.835, -FRONT - 0.044, 0.047), (0.034, 0.016, 0.170), "BLACK")
    parts.box((-0.835, -FRONT - 0.033, 0.167), (0.050, 0.003, 0.012), WHITE)
    parts.box((-0.927, -FRONT - 0.002, 0.040), (0.096, 0.004, 0.152), LIGHT)
    for x, z in ((-0.955, 0.088), (-0.943, 0.088), (-0.900, 0.088), (-0.955, 0.062), (-0.900, 0.062), (-0.955, 0.038),
                 (-0.900, 0.038), (-0.953, -0.010)):
        parts.box((x, -FRONT - 0.008, z), (0.008, 0.008, 0.008), "PLASTIC_BLACK")
    for i in range(5):
        parts.box((-0.955 + 0.014 * i, -FRONT - 0.005, 0.014), (0.012, 0.002, 0.011), WHITE)
    parts.turned([(0.011, 0.0), (0.009, 0.012), (0.0, 0.012)], Vector((-0.905, -FRONT - 0.004, -0.016)), (0, -1, 0),
                 "PLASTIC_BLACK", 8)
    parts.made("CABIN_LIGHTS_PANEL", into, detail=1)
    decals.label("CABIN_LIGHTS_TITLE", "LIGHTS", 0.006, (-0.927, -FRONT - 0.0044, 0.106), (0, -1, 0), (0, 0, 1), None,
                 into)


def build(into):
    for piece in (front, attendant, sign_box, beam, panel):
        piece(into)
