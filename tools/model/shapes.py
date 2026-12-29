"""Shapes an aircraft is built from: a streamlined body from stations, a wing from a planform, an upright fin.

Each is the left half (x >= 0) of the shape, with smooth normals; mesh.both_sides() adds the right half, so
left and right always match. Axes as in mesh.py.
"""
import math

from .mesh import Mesh, cross, join, smooth, sub, unit


def loft(rings, start=None, end=None):
    """The skin over rings of points, each ring an open line with the same number of points; a closed ring
    repeats its first point. start and end are pointed tips before the first and after the last ring.

    The skin faces the way of (direction along a ring) x (direction from ring to ring)."""
    count = len(rings[0])
    positions = [point for ring in rings for point in ring]
    triangles = []
    for ring in range(len(rings) - 1):
        for step in range(count - 1):
            a, d = ring * count + step, (ring + 1) * count + step
            triangles += [(a, a + 1, d + 1), (a, d + 1, d)]
    if start is not None:
        positions.append(start)
        triangles += [(len(positions) - 1, step + 1, step) for step in range(count - 1)]
    if end is not None:
        positions.append(end)
        last = (len(rings) - 1) * count
        triangles += [(last + step, last + step + 1, len(positions) - 1) for step in range(count - 1)]
    return Mesh(positions, triangles=triangles)


def cap(ring, at_end):
    """A flat lid on the first ring of a loft, or on its last (at_end), with the lid's own normal: a hard edge.

    An open ring is closed along the line between its two ends, as the half of a mirrored part is."""
    closed = ring[0] == ring[-1]
    points = ring[:-1] if closed else ring
    middle = (tuple(math.fsum(point[axis] for point in points) / len(points) for axis in range(3)) if closed
              else tuple((ring[0][axis] + ring[-1][axis]) / 2 for axis in range(3)))
    fan = [(0, step + 1, step + 2) if at_end else (0, step + 2, step + 1) for step in range(len(ring) - 1)]
    total = [0.0, 0.0, 0.0]
    positions = [middle] + list(ring)
    for a, b, c in fan:
        face = cross(sub(positions[b], positions[a]), sub(positions[c], positions[a]))
        total = [total[axis] + face[axis] for axis in range(3)]
    return Mesh(positions, [unit(total)] * len(positions), triangles=fan)


def half_ring(z, middle_y, half_width, half_height, steps):
    """Half an ellipse across the aircraft at z: from its top round the left side to its bottom."""
    ring = []
    for step in range(steps + 1):
        angle = math.pi * step / steps
        x = half_width * math.sin(angle) if 0 < step < steps else 0.0
        ring.append((x, middle_y + half_height * math.cos(angle), z))
    return ring


def body(stations, steps):
    """The left half of a closed, streamlined body along the aircraft's length, on the middle plane.

    stations run from the front to the back as (z, y of the middle, half width, half height); a first or last
    station without size is a pointed tip. steps is the number of faces round each half."""
    tips = [None, None]
    for which, station in ((0, stations[0]), (1, stations[-1])):
        if station[2] == 0 and station[3] == 0:
            tips[which] = (0.0, station[1], station[0])
    inner = stations[1 if tips[0] else 0:len(stations) - (1 if tips[1] else 0)]
    return smooth(loft([half_ring(*station, steps) for station in inner], tips[0], tips[1]), half=True)


def thickness(share, ratio):
    """Half the thickness of a section at a share of its chord (0 the front, 1 the back), in chords.

    The NACA four-digit thickness formula with a closed trailing edge; ratio is thickness over chord."""
    if share <= 0 or share >= 1:
        return 0.0
    return 5 * ratio * (0.2969 * math.sqrt(share) - 0.1260 * share - 0.3516 * share ** 2 + 0.2843 * share ** 3
                        - 0.1036 * share ** 4)


def spread(steps, start=0.0, stop=1.0):
    """Shares of the chord from start to stop, closer together near both ends."""
    return [start + (stop - start) * (1 - math.cos(math.pi * step / steps)) / 2 if 0 < step < steps
            else (start if step == 0 else stop) for step in range(steps + 1)]


def wing_ring(x, front_z, y, chord, ratio, steps):
    """A section along the flight direction at x: from its back over the top to its front and back underneath."""
    shares = spread(steps)
    top = [(x, y + thickness(share, ratio) * chord, front_z - share * chord) for share in reversed(shares)]
    under = [(x, y - thickness(share, ratio) * chord, front_z - share * chord) for share in shares[1:]]
    return top + under


def wing(stations, ratio, steps):
    """The left half of a wing or tailplane, with a flat tip. stations run from the middle plane to the tip as
    (x, z of the leading edge, y, chord); ratio is thickness over chord; steps the faces over the top."""
    rings = [wing_ring(*station, ratio, steps) for station in stations]
    return join(smooth(loft(rings), half=True), cap(rings[-1], True))


def planform_area(stations):
    """The area of both sides of a wing seen from above, from the same stations as wing()."""
    return 2 * math.fsum((b[0] - a[0]) * (a[3] + b[3]) / 2 for a, b in zip(stations, stations[1:]))


def fin_ring(y, front_z, chord, ratio, steps, start, stop):
    """The left side of an upright section at height y, from share start of its chord to share stop, closed
    onto the middle plane where the section is cut."""
    ring = [(thickness(share, ratio) * chord, y, front_z - share * chord) for share in spread(steps, start, stop)]
    if ring[0][0] > 0:
        ring.insert(0, (0.0, y, ring[0][2]))
    if ring[-1][0] > 0:
        ring.append((0.0, y, ring[-1][2]))
    return ring


def fin(stations, ratio, steps, start=0.0, stop=1.0):
    """The left half of an upright surface on the middle plane, with flat ends. stations run upwards as (y, z
    of the leading edge, chord); start and stop cut out a part of the chord, such as a rudder behind its hinge."""
    rings = [fin_ring(*station, ratio, steps, start, stop) for station in stations]
    return join(smooth(loft(rings), half=True), cap(rings[0], False), cap(rings[-1], True))
