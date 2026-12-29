"""Belts that lie on what is under them: webbing along a path pressed onto a cushion, with its metal ends."""
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

from blender.cockpit.cushions import SEAT_TOP, from_back
from blender.cockpit.shapes import Solid, place
from blender.cockpit.soft import smooth_path

WIDE, THICK = 0.044, 0.0022  # webbing of a crew harness, usual size
CLEAR = 0.0030


def tree_of(*things):
    """One search tree over the meshes of several objects with the same parent and no turn of their own."""
    points, faces = [], []
    for thing in things:
        start = len(points)
        points += [vertex.co.copy() for vertex in thing.data.vertices]
        faces += [[start + one for one in face.vertices] for face in thing.data.polygons]
    return BVHTree.FromPolygons(points, faces)


def lie(tree, path, free=()):
    """Points and directions of a belt whose path is pressed onto a surface. `free` lists the numbers of the given
    points between which the belt hangs in the air."""
    parts = 7
    points = [Vector(p) for p in smooth_path(path, parts)]
    spots, ups = [], []
    for i, point in enumerate(points):
        near, normal, _, far = tree.find_nearest(point)
        spots.append(point if i // parts in free else near + normal * CLEAR)
        ups.append(normal)
    for _ in range(5):
        for line in (spots, ups):
            line[1:-1] = [(a + 2 * b + c) / 4 for a, b, c in zip(line, line[1:], line[2:])]
    return spots, [up.normalized() for up in ups]


def webbing(solid, spots, ups, wide=WIDE, curl=0.0):
    """The strap itself, with its edges bent by `curl`."""
    rings = []
    for i, (spot, up) in enumerate(zip(spots, ups)):
        ahead = spots[min(i + 1, len(spots) - 1)] - spots[max(i - 1, 0)]
        side = up.cross(ahead).normalized()
        up = ahead.cross(side).normalized()
        line = [(x, curl * abs(2 * x) ** 2) for x in (-0.5, -0.25, 0.25, 0.5)]
        rings.append([spot + side * x * wide + up * (z + THICK / 2) for x, z in line]
                     + [spot + side * x * wide + up * (z - THICK / 2) for x, z in line[::-1]])
    solid.loft(rings, "BELT", uv=True)
    return end_frame(spots[-1], spots[-1] - spots[-3], ups[-1])


def end_frame(at, ahead, up):
    """A matrix at a belt's end: y along the belt, z away from what it lies on."""
    ahead = ahead.normalized()
    side = ahead.cross(up).normalized()
    turn = Matrix((side, ahead, side.cross(ahead))).transposed()
    return Matrix.Translation(at) @ turn.to_4x4()


def tongue(solid, at):
    """A metal end that goes into the buckle: a slotted loop with a flat tongue."""
    outline = [(-0.026, -0.012), (0.026, -0.012), (0.026, 0.008), (0.011, 0.020), (0.011, 0.044), (0.007, 0.049),
               (-0.007, 0.049), (-0.011, 0.044), (-0.011, 0.020), (-0.026, 0.008)]
    solid.plate(outline, 0.0026, "CHROME", at @ place((0, 0, 0.004)), 0.0007, 1)
    solid.box((0.034, 0.005, 0.0045), "PLASTIC_BLACK", at @ place((0, 0.001, 0.0035)), 0.001, 1)


def buckle(solid, at):
    """The round buckle all belts meet in, with its turning knob on top."""
    solid.lathe([(0, -0.004), (0.029, -0.004), (0.031, -0.001), (0.031, 0.010), (0.028, 0.013), (0.0245, 0.0135),
                 (0.0245, 0.0155), (0.0235, 0.018), (0.018, 0.0195), (0, 0.0195)], "STEEL", at, 28)
    solid.box((0.040, 0.0085, 0.008), "RED", at @ place((0, 0, 0.021)), 0.0025)
    for turn in (0, 72, 144, 216, 288):
        solid.box((0.020, 0.016, 0.007), "PLASTIC_BLACK", at @ place(z=turn) @ place((0, 0.030, 0.0035)), 0.002, 1)


def harness(name, seat, back, into, parent):
    """Two shoulder straps over the top of the back, two lap straps and one between the legs, left as a pilot
    leaves them: the buckle on the cushion, the shoulder straps hanging down in front."""
    tree, solid = tree_of(seat, back), Solid()
    for side in (-1, 1):
        over = [from_back(side * x, out, high) for x, out, high in (
            (0.050, -0.085, 0.52), (0.050, -0.080, 0.62), (0.052, -0.03, 0.665), (0.055, 0.03, 0.650),
            (0.060, 0.055, 0.565), (0.068, 0.045, 0.47), (0.080 + 0.006 * side, 0.045, 0.38),
            (0.090 + 0.012 * side, 0.060, 0.28 + 0.02 * side))]
        end = webbing(solid, *lie(tree, over))
        tongue(solid, end @ place((0, 0.008, 0)))
        solid.box((0.050, 0.030, 0.006), "STEEL", end @ place((0, -0.075, 0.002)), 0.0015, 1)
    top, hip = SEAT_TOP, SEAT_TOP - 0.085
    lap = [(0.262, -0.035, hip), (0.256, 0.000, top - 0.03), (0.225, 0.045, top), (0.16, 0.085, top),
           (0.09, 0.115, top)]
    end = webbing(solid, *lie(tree, lap, free=(0, 1)), curl=0.002)
    buckle(solid, end @ place((0, 0.030, 0.002), z=25))
    lap = [(-0.262, -0.035, hip), (-0.256, 0.005, top - 0.03), (-0.222, 0.060, top), (-0.17, 0.120, top),
           (-0.125, 0.185, top), (-0.098, 0.235, top)]
    tongue(solid, webbing(solid, *lie(tree, lap, free=(0, 1)), curl=0.002) @ place((0, 0.008, 0)))
    middle = [(0.0, 0.300, top - 0.085), (0.0, 0.292, top - 0.03), (-0.004, 0.258, top), (-0.014, 0.205, top)]
    tongue(solid, webbing(solid, *lie(tree, middle, free=(0,)), 0.036) @ place((0, 0.008, 0)))
    for side in (-1, 1):   # where the lap straps are bolted on
        solid.box((0.006, 0.030, 0.060), "STEEL", place((side * 0.262, -0.036, hip - 0.018), x=-18), 0.002, 1)
        solid.lathe([(0.011, 0), (0.011, 0.004), (0.006, 0.007), (0, 0.007)], "CADMIUM",
                    place((side * 0.265, -0.040, hip - 0.035), y=90 * side), 10)
    return solid.thing(name + "_HARNESS", into, parent, sharp=50)


def patch(solid, tree, corner_points, material, lift=0.0045, parts=(3, 9)):
    """A piece of cloth sewn onto a cushion between four corners: smoother than what is below, with a turned edge."""
    a, b, c, d = (np.array(p, float) for p in corner_points)
    across, along = parts
    net, ups = np.zeros((along + 1, across + 1, 3)), np.zeros((along + 1, across + 1, 3))
    for j in range(along + 1):
        for i in range(across + 1):
            u, v = i / across, j / along
            near, normal, _, _ = tree.find_nearest(Vector((a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + c * u) * v))
            net[j, i], ups[j, i] = near, normal
    skin = net.copy()
    for _ in range(40):
        net[1:-1] = (net[:-2] + 2 * net[1:-1] + net[2:]) / 4
    up = Vector(ups.mean((0, 1))).normalized()
    lift += max(0.0, float(((skin - net) @ np.array(up)).max()))
    top = [Vector(one) + up * lift for one in net.reshape(-1, 3)]
    row = across + 1
    solid.add(top, [(j * row + i, j * row + i + 1, (j + 1) * row + i + 1, (j + 1) * row + i)
                    for j in range(along) for i in range(across)], material)
    rim = (list(range(row)) + [j * row + across for j in range(1, along + 1)]
           + [along * row + i for i in range(across - 1, -1, -1)] + [j * row for j in range(along - 1, 0, -1)])
    solid.loft([[top[i] - up * (lift + 0.006) for i in rim], [top[i] for i in rim]], material, caps=(False, False))
