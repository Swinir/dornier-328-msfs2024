"""The outside shape of an engine nacelle, as a function: where the skin is at a distance behind the propeller.

Places are in metres from the point where the propeller blades' axes meet: aft behind it, x to the right wing, z up.
Every section is a rounded shape with a round barrel for the exhaust growing out of its lower rear.
Both nacelles have the same shape: what differs from side to side is in openings.py.

Outlines: side view from the 328.eu drawing of 2013 (its propeller stands at x = 5.60 m), width from the 2006 top view,
both checked on photos 001, 005, 009, 010, 019 and 020. Widths under the wing are read from photos 101 and 119.
"""
import math

import numpy as np

from blender.propeller import build as propeller
from blender.propeller.blade import smooth

FRONT, REAR = 0.175, 3.680        # the front edge, photo 001; the gap ahead of the flap's fairing (wing/supports.py)
ROOF, ROOF_AT = 3.650, (0.26, 0.30)  # over these heights it ends sooner: the closed flap's nose reaches to 3.665
RINGS = (0.455, 1.50, 2.41)      # joints all round: photos 019 and 020 through their cameras, 3 cm
SPLIT, UPPER = -0.41, 0.32        # the lower cowl's edge, and the panel line that runs to the wing: photos 005, 123
LIP_LOW, LIP_TOP = (3.59, -0.505), (3.99, -0.02)  # the exhaust's oblique cut, aft and up: photos 005, 013, 019, 020

# behind the propeller, upper edge. It sinks into the wing, whose skins lie 0.21 and 0.61 up in the middle.
TOP = ((0.150, 0.335), (0.200, 0.360), (0.300, 0.387), (0.480, 0.425), (0.900, 0.520), (1.480, 0.600), (1.900, 0.638),
       (2.220, 0.655), (2.550, 0.668), (2.800, 0.655), (2.950, 0.605), (3.150, 0.520), (3.500, 0.400),
       (3.680, 0.360), (3.940, 0.360))
BOTTOM = ((0.150, -0.600), (0.200, -0.622), (0.300, -0.655), (0.450, -0.690), (0.650, -0.717), (1.100, -0.740),
          (1.500, -0.742), (1.800, -0.730), (2.100, -0.702), (2.400, -0.652), (2.650, -0.595), (2.900, -0.500),
          (3.200, -0.330), (3.500, -0.140), (3.680, -0.045), (3.940, -0.035))
# half the width: under the wing, and over it
WIDE = ((0.150, 0.335), (0.270, 0.372), (0.550, 0.445), (0.900, 0.490), (1.300, 0.505), (1.750, 0.505), (2.100, 0.490),
        (2.500, 0.450), (2.900, 0.390), (3.300, 0.325), (3.680, 0.300), (3.940, 0.300))
WIDE_ABOVE = ((0.150, 0.335), (0.270, 0.372), (0.550, 0.445), (0.900, 0.490), (1.300, 0.505), (1.750, 0.500),
              (2.100, 0.455), (2.550, 0.410), (2.750, 0.350), (2.920, 0.270), (3.100, 0.200), (3.940, 0.200))
WIDEST = ((0.150, 0.000), (0.500, -0.020), (1.500, -0.050), (2.500, 0.000), (3.300, 0.200), (3.680, 0.330),
          (3.940, 0.330))             # its height: estimate; at the rear as the fairing on the flap (wing/supports.py)
# 2 is an ellipse: photos 001, 119
POWER_LOW = ((0.150, 3.0), (0.500, 2.9), (1.500, 2.7), (2.600, 2.3), (3.680, 2.5), (3.940, 2.5))
POWER_TOP = 2.25
# the exhaust's barrel: middle's height, half width, half height.
# (its top stays clear of the flap's fairing when that is down)
BARREL = ((2.300, -0.240, 0.200, 0.250), (2.700, -0.260, 0.285, 0.290), (3.100, -0.252, 0.290, 0.281),
          (3.500, -0.258, 0.282, 0.250), (3.680, -0.272, 0.278, 0.230), (3.940, -0.290, 0.270, 0.200),
          (4.100, -0.305, 0.268, 0.192))
FILLET = 0.08                     # where the barrel meets the rest
DISH = (3.32, -0.125, 0.46, 0.095, 0.020)   # the oval hollow ahead of the exhaust, photo 005: aft, z, half sizes, depth


def curve(table, at, column=1):
    """A column of one of the tables above at some distances behind the propeller."""
    rows = np.asarray(table)
    return smooth(rows[:, 0], rows[:, column], np.clip(at, rows[0, 0], rows[-1, 0]))


def middle(aft):
    """The height from which a section is seen: its rays go out from here."""
    return curve(((0.15, -0.10), (2.4, -0.05), (3.0, -0.10), (3.68, -0.06), (3.94, -0.06)), aft)


def inside(aft, x, z):
    """Below 1 inside the plain section, without the barrel."""
    widest, above, below = curve(WIDEST, aft), curve(WIDE_ABOVE, aft), curve(WIDE, aft)
    share = np.clip((z - 0.24) / 0.26, 0, 1)             # the change of width lies inside the wing
    half = below + (above - below) * share * share * (3 - 2 * share)
    flare = np.clip((z - 0.08) / 0.24, 0, 1) * np.clip((aft - 2.15) / 0.35, 0, 1) * np.clip((REAR - aft) / 0.5, 0, 1)
    half = half + 0.045 * flare ** 2                     # the round corner under the wing: photo 101
    up = z > widest
    high = np.where(up, curve(TOP, aft) - widest, widest - curve(BOTTOM, aft))
    power = np.where(up, POWER_TOP, curve(POWER_LOW, aft))
    return (np.abs(x) / half) ** power + (np.abs(z - widest) / high) ** power


def reach(aft, turn):
    """From the middle of the section to the skin, along a direction: 0 is up, a quarter is to the right (radians)."""
    aft, turn = np.broadcast_arrays(np.asarray(aft, float), np.asarray(turn, float))
    side, up, centre = np.sin(turn), np.cos(turn), middle(aft)
    low, high = np.zeros(aft.shape), np.full(aft.shape, 1.6)
    for _ in range(34):                                  # halving the interval: the section is seen whole from here
        half = (low + high) / 2
        within = inside(aft, half * side, centre + half * up) < 1
        low, high = np.where(within, half, low), np.where(within, high, half)
    barrel_at, wide, tall = (curve(BARREL, aft, column) for column in (1, 2, 3))
    off = centre - barrel_at
    a, b = (side / wide) ** 2 + (up / tall) ** 2, up * off / tall ** 2
    c = (off / tall) ** 2 - 1
    root = np.sqrt(np.maximum(b * b - a * c, 0))
    barrel = np.where(b * b > a * c, (-b + root) / a, 0.0)
    size = FILLET * np.clip((aft - 2.3) / 0.6, 0, 1)
    joined = (low + barrel + np.hypot(low - barrel, size)) / 2
    at, height, long, high, deep = DISH
    inside_dish = 1 - ((aft - at) / long) ** 2 - ((centre + joined * up - height) / high) ** 2
    share = np.clip(inside_dish, 0, 1)
    return np.where(aft > 2.3, joined - deep * share * share * (3 - 2 * share), low)


def skin(aft, turn):
    """The skin's points (..., 3) as (x, y, z) in the aircraft's directions, from the propeller's middle."""
    far = reach(aft, turn)
    aft = np.broadcast_to(aft, far.shape)
    return np.stack([far * np.sin(turn), -aft, middle(aft) + far * np.cos(turn)], -1)


def normal(aft, turn):
    """The direction straight out of the skin."""
    step = 1e-4
    along = skin(np.asarray(aft) - step, turn) - skin(np.asarray(aft) + step, turn)
    around = skin(aft, np.asarray(turn) + step) - skin(aft, np.asarray(turn) - step)
    out = np.cross(around, along)
    return out / np.linalg.norm(out, axis=-1, keepdims=True)


def turn_at(aft, z, side):
    """The direction in which the skin lies at height z, on the right (side 1) or on the left (-1)."""
    aft = np.asarray(aft, float)
    low, high = np.zeros(aft.shape), np.full(aft.shape, math.pi)
    for _ in range(40):
        half = (low + high) / 2
        above = skin(aft, half)[..., 2] > z
        low, high = np.where(above, half, low), np.where(above, high, half)
    return side * low


def end(aft, turn):
    """How far the skin runs back in a direction: to the gap ahead of the flap's fairing or to the
    exhaust's oblique cut. `aft` is a first guess at the answer."""
    z = skin(aft, turn)[..., 2]
    high = np.clip((z - ROOF_AT[0]) / (ROOF_AT[1] - ROOF_AT[0]), 0, 1)
    return np.minimum(cut(z), REAR + (ROOF - REAR) * high)


def cut(z):
    """The exhaust's oblique cut: how far behind the propeller it lies at a height."""
    return LIP_LOW[0] + (z - LIP_LOW[1]) / (LIP_TOP[1] - LIP_LOW[1]) * (LIP_TOP[0] - LIP_LOW[0])


def place(side):
    """The propeller's middle on the aircraft, -1 left and 1 right: the origin of a nacelle."""
    return propeller.middle(side)
