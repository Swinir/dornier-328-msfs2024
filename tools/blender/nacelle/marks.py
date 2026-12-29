"""What lies on a nacelle's skin as decals: single fasteners along the joints, seams and screws of small covers, labels.
Most of the nacelle is composite, so there are no rivet rows: photo 005 in full size shows none."""
import math

import bmesh
import bpy
import numpy as np
from mathutils import Vector

from blender import decals
from blender.nacelle import details, openings, shape

STEP = 0.035                      # the strips' faces are this long, so that they follow the round skin
BESIDE = 0.024                    # a fastener's distance from its joint: photo 005
PITCH = {"fasteners": 0.100, "screws": 0.040}   # one head lies in the middle of so much of a strip: textures/rivets.py
RADIUS, SCREWS = 0.155, 0.132     # the round cover and the circle of its eight screws: photo 005
PANEL = (2.05, 0.48)              # front and top edge of the panel ahead of the wing's root: photos 005, 013
# The cover ahead of the flap: its open outline from the wing down to the fairing on the flap, photo 005
COVER = ((3.395, 0.265), (3.400, 0.205), (3.415, 0.185), (3.645, 0.052), (3.660, 0.050), (3.668, 0.062))
COVER_SCREWS = ((3.415, 0.250), (3.445, 0.195), (3.515, 0.152), (3.587, 0.110), (3.630, 0.085))


def spots(aft, turns):
    """Places on the skin, for directions at a distance behind the propeller."""
    turns = np.asarray(turns, float)
    return shape.skin(np.broadcast_to(np.asarray(aft, float), turns.shape), turns)


def spaced(path, pitch):
    """Places along a path, about `pitch` apart, half of that away from its ends."""
    run = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))])
    count = max(1, round(run[-1] / pitch))
    at = (np.arange(count) + 0.5) / count * run[-1]
    return np.stack([np.interp(at, run, path[:, axis]) for axis in range(3)], -1)


def heads(side):
    """The single fasteners of one nacelle: (name, kind, places). Their distances apart: photo 005."""
    found = []
    for flank, letter in ((-1, "LEFT"), (1, "RIGHT")):
        def turn(aft, z, flank=flank):
            return float(shape.turn_at(aft, z, flank))
        first, second = shape.RINGS[0] - BESIDE, shape.RINGS[1] + BESIDE
        front = spots(first, np.linspace(turn(first, -0.32), 0, 30))      # none below the red line
        line = np.linspace(second + 0.02, PANEL[0], 9)
        found += [("RING_1_" + letter, "fasteners", spaced(front, 0.145)),
                  ("RING_2_" + letter, "fasteners",
                   spaced(spots(second, np.linspace(turn(second, shape.UPPER + 0.03), 0, 20)), 0.125)),
                  ("UPPER_" + letter, "fasteners",
                   spaced(spots(line, [turn(aft, shape.UPPER + 0.03) for aft in line]), 0.19))]
    circle = ring(*openings.PLATES[side], side, SCREWS, 8)[:-1]
    return found + [("PLATE_SCREWS", "screws", circle), ("COVER_SCREWS", "screws", at_heights(COVER_SCREWS, side))]


def seams(side):
    """The seams of the small covers on the outboard side: (name, places)."""
    front, top = PANEL
    panel = [(front, z) for z in np.linspace(shape.UPPER + 0.004, top, 5)] + [(2.12, top), (2.19, top)]
    return [("PLATE_SEAM", ring(*openings.PLATES[side], side, RADIUS)), ("COVER_SEAM", at_heights(COVER, side)),
            ("PANEL_SEAM", at_heights(panel, side))]


def at_heights(places, side):
    return [shape.skin(aft, float(shape.turn_at(aft, z, side))) for aft, z in places]


def ring(aft, z, side, radius, count=24):
    """A closed circle on the skin."""
    spot, back, up, _ = details.frame(aft, z, side)
    turns = np.linspace(0, math.tau, count + 1)
    return [spot + back * radius * math.cos(turn) + up * radius * math.sin(turn) for turn in turns]


def single(name, kind, places, tree, into):
    """Fasteners farther apart than on the texture, as one object: at each place a piece of strip with one head."""
    pieces, reach, joined = [], PITCH[kind] / 2, bmesh.new()
    for place in map(Vector, places):
        way = tree.find_nearest(place)[1].cross(Vector((0, 1, 0))).normalized() * reach
        pieces.append(decals.strip(name, [place - way, place + way], kind, tree, into, STEP))
        joined.from_mesh(pieces[-1].data)
    joined.to_mesh(pieces[0].data)
    joined.free()
    for piece in pieces[1:]:
        bpy.data.meshes.remove(piece.data)               # takes its object along
    return pieces[0]


def settle(label, tree):
    """Splits a label's faces and lays them on the skin again: large ones would cut through its curve."""
    work = bmesh.new()
    work.from_mesh(label.data)
    bmesh.ops.subdivide_edges(work, edges=work.edges[:], cuts=2, use_grid_fill=True)
    for corner in work.verts:
        near, normal, _, _ = tree.find_nearest(corner.co)
        corner.co = near + normal * 0.0008
    work.to_mesh(label.data)
    work.free()
    return label


def make(into, side, letter, skin, hood):
    """All decals of one nacelle. `hood` is the left one's object, or None."""
    origin = np.array(shape.place(side))
    tree = decals.surface(skin)
    made = [single("NACELLE_%s_%s" % (name, letter), kind, [origin + place for place in places], tree, into)
            for name, kind, places in heads(side)]
    made += [decals.strip("NACELLE_%s_%s" % (name, letter), [Vector(origin + place) for place in places], "seam",
                          tree, into, STEP) for name, places in seams(side)]
    spot, _, up, out = details.frame(2.16 if side > 0 else 2.13, -0.490, side)       # photos 001, 005, 019, 020
    text = decals.label("NACELLE_FIRE_" + letter, "FIRE\nEXT.", 0.036, origin + spot, out, up, tree, into,
                        colour=(0.35, 0.02, 0.05), style="red box", width=0.177)
    made.append(settle(text, tree))
    if hood:
        aft, z, _, _, rise = details.HOOD
        spot, _, up, out = details.frame(aft + 0.01, z, side)
        text = decals.label("NACELLE_HOOD_LABEL_" + letter, "NO HOLD\nNO STEP", 0.026,      # photo 005
                            origin + spot + out * rise, out, up, hood, into, style="boxed", width=0.224)
        made.append(settle(text, decals.surface(hood)))
    for one in made:
        one["detail"] = 1
    return made
