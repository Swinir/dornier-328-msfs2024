"""The backrest of a passenger seat: slim, with a round head, sewn seams and what lies over it.

After a photo of a 328-110 built in 1999; its height and width are from the support sheet's cross-section."""
import math

LEAN = math.atan(0.205)
COVER, SEAM = "LEATHER", "PLASTIC_BLACK"
# The back from its foot to its top: height, half its width, thickness, how far its front stands out.
BACK = ((0.360, 0.208, 0.084, 0.004), (0.780, 0.220, 0.082, 0.0),
        (0.880, 0.222, 0.084, 0.003), (0.945, 0.221, 0.094, 0.014), (1.000, 0.214, 0.094, 0.014),
        (1.040, 0.200, 0.084, 0.010), (1.070, 0.176, 0.066, 0.002), (1.090, 0.140, 0.042, -0.008),
        (1.099, 0.095, 0.018, -0.018))
CURVE = 3.6  # how square the back is seen from above: 2 is an ellipse


def front_of_back(z):
    """How far behind the cushion's front the back's front is at a height."""
    return -0.425 - (z - 0.42) * math.tan(LEAN)


def back(parts, x):
    """The backrest with its round head, and its seams."""
    rings = []
    for z, half, thick, out in BACK:
        middle, ring = front_of_back(z) + out - thick / 2, []
        for k in range(14):
            across, ahead = math.cos(math.tau * (k + 0.5) / 14), math.sin(math.tau * (k + 0.5) / 14)
            ring.append((x + math.copysign(abs(across) ** (2 / CURVE), across) * half,
                         middle + math.copysign(abs(ahead) ** (2 / CURVE), ahead) * thick / 2, z))
        rings.append(ring)
    parts.loft(rings, COVER, ends=(False, True))
    for way in (-1, 1):
        lines = [[(x + way * (0.090 + 0.045 * (z - 0.4) / 0.6) + shift, skin(0.1, z, 1) + 0.003, z)
                  for z in (0.44, 0.52, 0.65, 0.78, 0.88, 0.95)] for shift in (-0.002, 0.002)]
        parts.band(*lines, (0, 1, 0), SEAM)
    xs = [-0.190 + 0.076 * i for i in range(6)]
    parts.band(*([(x + across, skin(across, z, -1) - 0.003, z) for across in xs] for z in (0.893, 0.897)), (0, -1, 0),
               SEAM)


def between(height):
    """Half the width, the thickness and the bulge of the back at a height."""
    k = next((k for k in range(1, len(BACK)) if BACK[k][0] >= height), len(BACK) - 1)
    share = min(1.0, (height - BACK[k - 1][0]) / (BACK[k][0] - BACK[k - 1][0]))
    return [BACK[k - 1][i] + (BACK[k][i] - BACK[k - 1][i]) * share for i in (1, 2, 3)]


def skin(across, z, way):
    """The back's surface in front (way 1) or behind (way -1), at a distance from its middle and a height."""
    half, thick, out = between(z)
    round_off = max(0.0, 1 - min(1.0, abs(across) / half) ** CURVE) ** (1 / CURVE)
    return front_of_back(z) + out - thick / 2 + way * thick / 2 * round_off


def over(parts, x, columns, lift, material):
    """A cover or a strap laid over the head of the back. Each column has its distance from the middle and the heights
    where it ends in front and behind."""
    lines, steps = [], 4
    for across, front, rear in columns:
        crown = 1.099
        for (low, wide, _, _), (high, less, _, _) in zip(BACK, BACK[1:]):
            if low > 1.0 and wide >= abs(across) > less:
                crown = low + (high - low) * (wide - abs(across)) / (wide - less)
        _, thick, out = between(crown)
        middle, line = front_of_back(crown) + out - thick / 2, []
        for k in range(steps):
            z = front + (crown - 0.012 - front) * k / (steps - 1)
            line.append((x + across, skin(across, z, 1) + lift, z + lift * k / steps))
        line += [(x + across, middle + way * 0.008, crown + lift) for way in (1, -1)]
        for k in range(steps):
            z = crown - 0.012 + (rear - crown + 0.012) * k / (steps - 1)
            line.append((x + across, skin(across, z, -1) - lift, z + lift * (1 - k / steps)))
        lines.append(line)
    size, runs = len(lines[0]), [0.0]
    for one, other in zip(lines[0], lines[0][1:]):
        runs.append(runs[-1] + math.dist(one, other))
    faces = [(a * size + i, (a + 1) * size + i, (a + 1) * size + i + 1, a * size + i + 1)
             for a in range(len(lines) - 1) for i in range(size - 1)]
    uv = [[(columns[corner // size][0], runs[corner % size]) for corner in face] for face in faces]
    parts.add([point for line in lines for point in line], faces, material, uv)
