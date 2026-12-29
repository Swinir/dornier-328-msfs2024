"""Draws a model from the side, from above and from the front as grey pictures, to show a shape without the sim.

The views are flat (no perspective), lit from above and from the front left of each view. What is nearer hides
what is farther; a triangle seen from behind is not drawn.
"""
import math

from .mesh import cross, dot, sub, unit
from .png import Canvas

VIEWS = {  # name: (what points to the right in the picture, what points up, what points at the viewer)
    "side": ((0, 0, -1), (0, 1, 0), (1, 0, 0)),   # from the left: the nose is on the left
    "top": ((0, 0, -1), (-1, 0, 0), (0, 1, 0)),   # from above: the nose is on the left, the left wing at the bottom
    "front": ((1, 0, 0), (0, 1, 0), (0, 0, 1)),   # from the front: the aircraft's left wing is on the right
}
LIGHT = unit((-0.35, 0.6, 0.72))  # where the light comes from: (right, up, towards the viewer)
DARK, BRIGHT, PAPER = 70, 240, 255


def crossings(corners, y):
    """Where the line across the picture at height y cuts a triangle's edges: the x of each cut."""
    cuts = []
    for (x0, y0, _), (x1, y1, _) in zip(corners, corners[1:] + corners[:1]):
        if (y0 <= y < y1) or (y1 <= y < y0):
            cuts.append(x0 + (x1 - x0) * (y - y0) / (y1 - y0))
    return cuts


def picture(triangles, view, scale=32, margin=8):
    """The triangles (three points each, in metres) as a grey Canvas, `scale` pixels to the metre."""
    axes = VIEWS[view]
    seen = [[tuple(dot(point, axis) for axis in axes) for point in triangle] for triangle in triangles]
    left = min(point[0] for triangle in seen for point in triangle)
    top = max(point[1] for triangle in seen for point in triangle)
    width = math.ceil((max(point[0] for triangle in seen for point in triangle) - left) * scale - 1e-9) + 2 * margin
    height = math.ceil((top - min(point[1] for triangle in seen for point in triangle)) * scale - 1e-9) + 2 * margin
    canvas = Canvas(width, height, (PAPER,))
    nearest = [-math.inf] * (width * height)
    for triangle in seen:
        facing = cross(sub(triangle[1], triangle[0]), sub(triangle[2], triangle[0]))
        if facing[2] <= 1e-12:
            continue
        shade = round(DARK + (BRIGHT - DARK) * max(0.0, dot(unit(facing), LIGHT)))
        # in pixels: x to the right, y down, and how near the viewer
        corners = [((x - left) * scale + margin, (top - y) * scale + margin, near) for x, y, near in triangle]
        x0, y0, near0 = corners[0]
        along, down = -facing[0] / facing[2] / scale, facing[1] / facing[2] / scale  # change of nearness per pixel
        first = max(0, math.ceil(min(corner[1] for corner in corners) - 0.5))
        last = min(height - 1, math.floor(max(corner[1] for corner in corners) - 0.5))
        for row in range(first, last + 1):
            cuts = crossings(corners, row + 0.5)
            if len(cuts) < 2:
                continue
            start, stop = max(0, math.ceil(min(cuts) - 0.5)), min(width - 1, math.floor(max(cuts) - 0.5))
            near = near0 + (start + 0.5 - x0) * along + (row + 0.5 - y0) * down
            for at in range(row * width + start, row * width + stop + 1):
                if near > nearest[at]:
                    nearest[at] = near
                    canvas.pixels[at] = shade
                near += along
    return canvas
