"""The cabin's cross-section: the lining follows the body's tube at a fixed depth, not the fairings on the tube."""
import functools
import math

from mathutils import Vector

from blender.body import surface
from blender.cabin.places import LINING


@functools.lru_cache(maxsize=None)
def _shape(back):
    return surface.BODY.section(back)


def _spot(back, angle, depth):
    shape = _shape(back)
    far = surface.BODY.tube(shape, abs(angle)) - depth
    return Vector((far * math.sin(angle), -back, shape["widest at"] + far * math.cos(angle)))


def at_angle(back, angle, depth=LINING):
    """The point at an angle from the top (positive to the right), `depth` inside the tube, and the way outwards."""
    along = _spot(back, angle + 0.02, depth) - _spot(back, angle - 0.02, depth)
    return _spot(back, angle, depth), Vector((-along.z, 0.0, along.x)).normalized()


def at(place, depth=LINING):
    """The same under a flat place (metres behind the nose, way round) of the body's sheet."""
    back = place[0]
    skin = surface.place(back, surface.signed(place[1]))
    return at_angle(back, math.atan2(skin.x, skin.z - _shape(back)["widest at"]), depth)


@functools.lru_cache(maxsize=None)
def half_width(back, height, depth=LINING):
    """How far the lining is from the middle plane at a height."""
    low, high = 0.0, math.pi
    for _ in range(30):
        half = (low + high) / 2
        low, high = (half, high) if _spot(back, half, depth).z > height else (low, half)
    return _spot(back, low, depth).x


@functools.lru_cache(maxsize=None)
def ceiling(back, x, depth=LINING):
    """How high the lining is at a distance from the middle plane."""
    low, high = 0.0, math.pi / 2
    for _ in range(30):
        half = (low + high) / 2
        low, high = (half, high) if _spot(back, half, depth).x < abs(x) else (low, half)
    return _spot(back, low, depth).z


def angle_at(back, height, side, depth=LINING):
    """The angle from the top at which the lining has a height, on one side (-1 left, 1 right)."""
    return side * math.atan2(half_width(back, height, depth), height - _shape(back)["widest at"])
