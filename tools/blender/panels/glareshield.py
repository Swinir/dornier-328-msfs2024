"""The glareshield: its blue face with clocks and lights, and the padded black shelf over it.

The outline comes from photos 031, 032 and 036 through places.py. Checked through the solved cameras of 031 and of two
more cockpits: the flat middle of the edge ends 0.23 to 0.26 m from the centre line there. The shelf's top, which no
photo shows, is an estimate that ends at the windscreen.
"""
import math

import bpy
from mathutils import Vector

from blender.panels import guidance, paints, screens, seal
from blender.panels.board import Board, make
from blender.panels.kinds import lay_out
from blender.panels.legends import AMBER, RED, WHITE
from blender.panels.places import BROW, BROW_THICK, BROW_THIN, FACE_TIP, GLARE, GLARE_HEIGHT, MAIN, MAIN_TOP
from blender.panels.solids import Solid, tube

MM = 0.001
EDGE = 11                   # points round the padded edge
HALF = 0.247                # where the face bends back towards the sides
ACROSS = (-0.672, -0.6715, -0.670, -0.6675, -0.664, -0.6595, -0.655, -0.651, -0.6495, -0.6465, -0.6425, -0.637,
          -0.630, -0.615, -0.60, -0.53, -0.45, -0.37, -0.30, -0.247, -0.18, -0.09, 0.0)
# x near the end, and how far over or under the straight upper edge: a quarter of an ellipse
ROUND = ((0.615, 0.0090), (0.630, 0.0085), (0.637, 0.0070), (0.6425, 0.0045), (0.6465, 0.0010), (0.6495, -0.0040),
         (0.651, -0.0100))
SOFT_END = 0.040            # over this length the padded edge gets round towards its two ends
BESIDE = ("COCKPIT_LINING", "COCKPIT_FRAME_FRONT_L", "COCKPIT_FRAME_FRONT_R")      # what the face runs into
SQUARE = {"wide": 20.0, "painted": False}


def between(points, x):
    """The place at `x` on a line of points that starts in the middle."""
    x = abs(x)
    for one, other in zip(points, points[1:]):
        if x <= other[0] + 1e-9:
            share = (x - one[0]) / (other[0] - one[0])
            return [a + (b - a) * share for a, b in zip(one, other)]
    return list(points[-1])


def grid(rows, paint, after=None, other=None):
    """A skin through rows of points, each row running from left to right, seen from the side the pilot sits. From the
    step number `after` on it has the `other` paint."""
    solid, wide = Solid(), len(rows[0])
    for row in rows:
        solid.points += [tuple(point) for point in row]
    for j in range(len(rows) - 1):
        for i in range(wide - 1):
            a = j * wide + i
            solid.faces.append((a, a + 1, a + wide + 1, a + wide))
            solid.paints.append(other if after is not None and j >= after else paint)
    return solid


def padded(front, under, top, x):
    """The round front edge of the shelf at a place across, from its underside up to its top, which towards both ends
    of the shelf becomes thin and draws back."""
    along = min(1.0, max(0.0, abs(x) - (BROW[-1][0] - SOFT_END)) / SOFT_END)
    share, half = max(0.10, math.sqrt(1 - along * along)), (top - under) / 2
    middle, deep = (top + under) / 2, min(0.013, 1.1 * half)
    turns = [math.pi * i / EDGE for i in range(EDGE)]
    return [(front + 0.020 * (1 - share) + deep * (1 - math.sin(turn) ** 0.8),
             middle - half * share * math.copysign(abs(math.cos(turn)) ** 0.8, math.cos(turn)))
            for turn in (t * EDGE / (EDGE - 1) for t in turns)]


def build(into):
    """The glareshield: its top, padded edge, face and side lights."""
    stations = list(ACROSS) + [-x for x in reversed(ACROSS[:-1])]
    bend = (HALF, *GLARE.at(HALF, GLARE_HEIGHT).yz)
    tip = [between([bend, FACE_TIP], x) for x, _ in ROUND]   # the face ends round (all photos)
    tip = [(x, y, z + lift) for (x, y, z), (_, lift) in zip(tip, ROUND)]
    top = [(0.0, *GLARE.at(0, GLARE_HEIGHT).yz), bend, *tip, (0.672, -1.975, 0.110)]
    shelf = []
    for x in stations:
        _, edge_y, edge_z = between(BROW, x)
        _, face_y, face_z = between(top, x)
        reach = -1.450 - 0.585 * (abs(x) / 0.735) ** 2       # the front end follows the windscreen's foot
        share = max(0.0, abs(x) - HALF) / (BROW[-1][0] - HALF)
        thick = BROW_THICK + (BROW_THIN - BROW_THICK) * share
        under = edge_z - thick
        shelf.append([(face_y + 0.004, face_z), *padded(edge_y, under, edge_z, x),
                      ((edge_y + reach) / 2, edge_z * 0.75 + 0.115 * 0.25), (reach, 0.100)])
    rows = [[(x, *place) for x, place in zip(stations, row)] for row in zip(*shelf)]
    pad = grid(rows, paints.PAD, EDGE, paints.SIDES)           # photo 036: only the edge is black
    for row in ([(x, y - 0.0002, z + 0.0004) for x, y, z in rows[EDGE]],):
        pad = pad + tube(row, 0.0009, paints.KNOB, 5)        # the seam of the cover
    make("PANELS_GLARESHIELD_PAD", pad, into, sharp=60)
    blue = face(into, top)
    beside = [bpy.data.objects[name] for name in BESIDE if name in bpy.data.objects]
    if beside:                                               # not there when the panels are built alone
        bpy.context.view_layer.update()
        rubber = Solid()
        for line in seal.joints(blue, beside, paints.BLUE):
            rubber = rubber + tube(line, 0.0032, paints.BRUSH, 8)
        make("PANELS_GLARESHIELD_SEAL", rubber, into, sharp=60)
    guidance.build(into)
    board = Board("PANELS_GLARE_LIGHTS", GLARE, into)
    rows = []
    for side, way in (("L", -1), ("R", 1)):                 # one button for warning and caution, one for the glideslope
        rows += [("MASTER_WARNING_" + side, "button", way * 248, 69, {
            **SQUARE, "says": "master warning and master caution", "page": "93, 650, 797",
            "legends": [("WARNG", RED, 3.2, 2.7), ("CAUTN", AMBER, -3.2, 2.7)]}),
                 ("GS_CNCL_" + side, "button", way * 248, 31, {
                     **SQUARE, "says": "GS CNCL", "page": "93, 797",
                     "legends": [("GS", WHITE, 3.4, 2.6), ("CNCL", AMBER, -3.4, 2.4, {"boxed": True})]})]
        board.pill("GS CNCL", way * 0.248, 0.0125, 0.023)
        screens.clock(side, way * 0.310, 0.051, GLARE.moved(0, 0, -0.0035), into)
    lay_out(board, rows)
    board.finish()


def face(into, top):
    """The blue face, bent back at both ends, and the plate under it that runs forward to the main panel."""
    lower = [Vector(FACE_TIP) - Vector((0, 0, 0.016)), GLARE.at(HALF, 0), GLARE.at(HALF, 0),
             Vector(FACE_TIP) - Vector((0, 0, 0.016))]
    behind = [MAIN.at(0.590, 0.012), MAIN.at(HALF, MAIN_TOP), MAIN.at(HALF, MAIN_TOP), MAIN.at(0.590, 0.012)]
    lip = [point + Vector((0, 0.0012, -0.0030)) for point in lower]
    rows = [[Vector((way * point.x, point.y, point.z)) for way, point in zip((-1, -1, 1, 1), row)]
            for row in (behind, lip, lower)]
    ring = [Vector(point) for point in top[2:-1]] + [Vector(FACE_TIP) - Vector((0, 0, 0.016))]
    solid = grid(rows, paints.BLUE)
    right = [Vector(point) for point in top[1:-1]]          # the upper edge from the bend to the tip
    left = [Vector((-point.x, point.y, point.z)) for point in right]
    below, first = 2 * len(lower), len(solid.points)         # the lower edge's points in the grid
    solid.points += [tuple(point) for point in left + right]
    ends = first + len(left)
    solid.faces += [(below, below + 1, *range(first, ends)), (below + 1, below + 2, ends, first),
                    (below + 2, below + 3, *reversed(range(ends, ends + len(right))))]
    solid.paints += [paints.BLUE] * 3
    for way in (-1, 1):         # black rubber round the end of the face: img/fl_26707011172.jpg
        solid = solid + tube([(way * p.x, p.y - 0.0008, p.z) for p in ring], 0.0021, paints.BRUSH, 8)
    return make("PANELS_GLARESHIELD_FACE", solid, into, sharp=20)
