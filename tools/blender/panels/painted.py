"""Painted marks round the knobs of a panel: arcs that grow, arrows for both ways of turning, a dimmer's little key."""
import math

from blender.panels import paints
from blender.panels.legends import MM
from blender.panels.solids import Solid, circle, prism, ring


def arc(near, wide, first, last, paint, count=9):
    """A painted arc round the origin from one angle to another, in degrees clockwise from the top. `near` is its
    inner radius; `wide` its width, or (at the first end, at the last end)."""
    start, end = wide if isinstance(wide, tuple) else (wide, wide)
    solid = Solid()
    for i in range(count + 1):
        angle, over = math.radians(90 - first - (last - first) * i / count), start + (end - start) * i / count
        solid.points += [((near + r) * math.cos(angle), (near + r) * math.sin(angle), 0.0002) for r in (0, over)]
    for i in range(count):
        quad = (2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1)
        solid.faces.append(quad if last > first else quad[::-1])
        solid.paints.append(paint)
    return solid


def crescent(board, u, v, kind, radius):
    """The arc round a knob that grows from its low to its high end; `warm` runs from blue to red."""
    near = radius * 1.12 + (0.0004 if kind == "white" else 0.0022)
    if kind == "white":
        board.fix(arc(near, (0.0004, 0.0026), -135, 135, paints.WHITE, 18), u, v)
    else:
        board.fix(arc(near, 0.0032, -135, 0, paints.LIGHT_BLUE), u, v)
        board.fix(arc(near, 0.0032, 0, 135, paints.RED), u, v)


def turn_arrows(board, u, v, radius, start=30, end=100, width=0.0006):
    """An arrow on each side of a knob, for turning it either way."""
    for way in (-1, 1):
        board.fix(arc(radius, width, way * start, way * end, paints.WHITE, 6), u, v)
        angle = math.radians(90 - way * end)
        head = prism([(-0.0013, 0.0), (0.0013, 0.0), (0.0, 0.0032)], 0.0, 0.0002, paints.WHITE)
        middle = radius + width / 2
        board.fix(head, u + middle * math.cos(angle), v + middle * math.sin(angle), spin=-way * (end + 90))


def double_key(board, u, v, inner, outer):
    """The small sign under a double dimmer: two circles, and what the inner and the outer knob do."""
    board.fix(ring(circle(0.0026, 14), circle(0.0021, 14), 0.0, 0.0002, paints.WHITE), u, v)
    board.fix(ring(circle(0.0012, 10), circle(0.0008, 10), 0.0, 0.0002, paints.WHITE), u, v)
    for words, up in ((inner, 2.6), (outer, -2.6)):
        board.line([(u + 0.0022, v + up * 0.4 * MM), (u + 0.0042, v + up * MM)], 0.0003)
        board.text(words, u + 0.0095, v + up * MM, 0.0021)
