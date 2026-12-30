"""Small solid shapes for the things that sit on the tail: plates, rods and blisters, as (points, faces)."""
import math

from mathutils import Vector


def plate(outline, out, thick, bevel=0.0015):
    """A flat plate from the outline of its middle plane, `thick` metres along `out`, with narrow bevels."""
    corners, up = [Vector(point) for point in outline], Vector(out).normalized()
    middle, count = sum(corners, Vector()) / len(corners), len(corners)
    points, faces = [], []
    for level, inwards in ((-0.5, bevel), (-0.5 + bevel / thick, 0.0), (0.5 - bevel / thick, 0.0), (0.5, bevel)):
        for corner in corners:
            points.append(corner + (middle - corner).normalized() * inwards + up * thick * level)
    for ring in range(3):
        for i in range(count):
            j = (i + 1) % count
            faces.append((ring * count + i, ring * count + j, (ring + 1) * count + j, (ring + 1) * count + i))
    faces += [tuple(range(count))[::-1], tuple(range(3 * count, 4 * count))]
    spokes = [corner - middle for corner in corners]
    if sum((one.cross(other) for one, other in zip(spokes, spokes[1:] + spokes[:1])), Vector()).dot(up) < 0:
        faces = [face[::-1] for face in faces]
    return points, faces


def rod(path, sizes, sides=8):
    """A closed rod along points, with a radius at each."""
    path = [Vector(point) for point in path]
    ahead = (path[-1] - path[0]).normalized()
    side = ahead.orthogonal().normalized()
    other = ahead.cross(side)
    points, faces = [], []
    for spot, size in zip(path, sizes):
        for k in range(sides):
            turn = math.tau * k / sides
            points.append(spot + (side * math.cos(turn) + other * math.sin(turn)) * size)
    for ring in range(len(path) - 1):
        for k in range(sides):
            n = (k + 1) % sides
            faces.append((ring * sides + k, ring * sides + n, (ring + 1) * sides + n, (ring + 1) * sides + k))
    last = (len(path) - 1) * sides
    return points, faces + [tuple(range(sides))[::-1], tuple(range(last, last + sides))]


def pod(start, along, up, out, stations, closed=True):
    """A half-round fairing on a surface, from `start` along `along`; `up` is across it on the surface and `out` away
    from it. `stations` are (how far along, half width, depth); a width of 0 makes a point. Its foot goes 6 mm into
    the surface. `closed` puts a wall across blunt ends."""
    start, along, up, out = (Vector(v) for v in (start, along, up, out))
    sides, points, faces, rings = 10, [], [], []
    for far, wide, deep in stations:
        turns = [math.pi * k / sides for k in range(sides + 1 if wide else 1)]
        rings.append(list(range(len(points), len(points) + len(turns))))
        points += [start + along * far + up * (wide * math.cos(turn)) + out * (deep * math.sin(turn) - 0.006)
                   for turn in turns]
    for one, other in zip(rings, rings[1:]):
        for k in range(sides):
            corners = [one[min(k, len(one) - 1)], one[min(k + 1, len(one) - 1)], other[min(k + 1, len(other) - 1)],
                       other[min(k, len(other) - 1)]]
            faces.append(tuple(dict.fromkeys(corners)))
    if closed:
        faces += [tuple(ring) for ring in (rings[0][::-1], rings[-1]) if len(ring) > 1]
    if up.cross(out).dot(along) > 0:
        faces = [face[::-1] for face in faces]
    return points, faces


def blister(start, along, up, out, long, wide, high):
    """A teardrop fairing, open at its rear end: round in front, straight behind."""
    stations = []
    for share in (0.0, 0.03, 0.10, 0.22, 0.40, 0.65, 1.0):
        size = math.sqrt(max(0.0, 1 - (1 - min(1.0, share / 0.45)) ** 2))
        stations.append((long * share, wide / 2 * size, high * size))
    return pod(start, along, up, out, stations, closed=False)


def turned(foot, across, along, profile, sides=16):
    """A surface turned round the axis across x along through `foot`; the two vectors are its half widths. `profile`
    holds (share of the half widths, or metres with unit vectors; metres up the axis). It faces outwards where the
    profile climbs and inwards where it falls; a share of 0 ends it in a point."""
    foot, up = Vector(foot), across.cross(along).normalized()
    points, faces, before = [], [], None
    for size, high in profile:
        turns = [math.tau * k / sides for k in range(sides if size else 1)]
        ring = list(range(len(points), len(points) + len(turns)))
        points += [foot + (across * math.cos(turn) + along * math.sin(turn)) * size + up * high for turn in turns]
        for k in range(sides if before else 0):
            n = (k + 1) % sides
            faces.append((before[k], before[n], ring[n], ring[k]) if size else (before[k], before[n], ring[0]))
        before = ring
    return points, faces


def joined(*parts):
    """Several shapes as one."""
    points, faces = [], []
    for some, their in parts:
        faces += [tuple(i + len(points) for i in face) for face in their]
        points += list(some)
    return points, faces
